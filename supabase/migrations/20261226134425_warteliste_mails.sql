-- ============================================================================
-- Mails an die Warteliste, Teil 2: Adresse bestätigen und Mail zum Start
--
-- Anstellen geht weiter sofort. Dazu kommt eine Mail mit einem Link, über den
-- man die Adresse bestätigt (Double-Opt-in). Zum Start schreiben wir nur an
-- bestätigte Adressen. Wer sieben Tage nach der Mail nicht bestätigt hat,
-- verliert den Platz.
--
-- Verschickt wird über die email_outbox (20261226101900_e_mails.sql). Solange
-- settings.emails_enabled aus ist, geht keine Mail raus und niemand verliert
-- seinen Platz. Beim Einschalten werden die Bestätigungen nachgeholt.
--
-- 1. waitlist_entries: Schlüssel für die Mails, bestätigt, Mail zum Start
-- 2. email_outbox: Empfänger von der Warteliste
-- 3. Bestätigungsmail vormerken, höchstens drei pro Adresse und Tag
-- 4. Öffentliche Funktionen
-- 5. Admin: Mail zum Start, Probe-Mails, Kennzahlen
-- 6. Worker: Adressen der Warteliste, mehr Geduld beim Tageslimit
-- 7. Aufräumen
--
-- Ersetzt werden limit_waitlist_attempts, get_waitlist_metrics,
-- claim_email_batch, finish_email_batch und run_cleanup (gleiches Verhalten,
-- ergänzt). join_waitlist und get_waitlist_entry liefern neue Spalten, das geht
-- nur mit drop und create. Die alten Spalten bleiben, wie sie waren.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Plätze
-- ----------------------------------------------------------------------------
alter table public.waitlist_entries
  add column mail_token uuid not null unique default gen_random_uuid(),
  add column confirmed_at timestamptz,
  add column launch_mail_at timestamptz;

comment on column public.waitlist_entries.token is
  'Schlüssel zum eigenen Platz (get_/update_waitlist_entry, leave_waitlist). Für niemanden lesbar, liegt nur im Browser.';
comment on column public.waitlist_entries.mail_token is
  'Schlüssel in den Mails an diese Adresse. Der Browser bekommt ihn beim Anstellen nicht: Wer ihn kennt, hat die Mail gelesen. Für niemanden lesbar.';
comment on column public.waitlist_entries.confirmed_at is
  'Wann die Adresse über den Link in der Mail bestätigt wurde. Zusammen mit created_at und locale der Nachweis der Einwilligung, der Wortlaut steht in der Git-Historie.';
comment on column public.waitlist_entries.launch_mail_at is
  'Wann der Versanddienst die Mail zum Start angenommen hat.';

grant select (confirmed_at, launch_mail_at) on table public.waitlist_entries to authenticated;

-- ----------------------------------------------------------------------------
-- 2. Ausgang: Empfänger ist ein Konto oder ein Platz auf der Warteliste
-- ----------------------------------------------------------------------------
alter table public.email_outbox
  alter column recipient_user_id drop not null,
  add column waitlist_number integer references public.waitlist_entries (number) on delete cascade,
  add constraint email_outbox_one_recipient check (num_nonnulls(recipient_user_id, waitlist_number) = 1);

comment on table public.email_outbox is
  'Ausstehende E-Mails. Die Adresse steht nicht hier, sondern wird beim Abholen aus auth.users oder waitlist_entries gelesen. Zugriff nur über RPCs.';
comment on column public.email_outbox.waitlist_number is
  'Empfänger auf der Warteliste, statt recipient_user_id. Mit dem Platz verschwindet auch die E-Mail.';

create index email_outbox_waitlist_idx on public.email_outbox (waitlist_number) where waitlist_number is not null;

-- Die Mail zum Start bekommt niemand zweimal
create unique index email_outbox_launch_once_idx on public.email_outbox (waitlist_number)
  where kind = 'warteliste_start' and status <> 'failed';

-- Merkt viele auf einmal vor, 40 pro Minute. So kommen Absagen und
-- Bestätigungen dazwischen noch durch, und der Versanddienst bremst nicht.
create function private.queue_waitlist_mails(p_kind public.email_kind, p_numbers integer[])
returns integer
language plpgsql
set search_path = ''
as $$
declare
  v_count integer;
begin
  insert into public.email_outbox (kind, waitlist_number, next_attempt_at)
  select p_kind, n.number, now() + make_interval(mins => ((n.position - 1) / 40)::integer)
  from unnest(p_numbers) with ordinality n (number, position)
  on conflict do nothing;
  get diagnostics v_count = row_count;
  return v_count;
end;
$$;

-- Verschickte Mail zum Start am Platz festhalten, der Ausgang wird nach 30 Tagen geleert
create function private.note_launch_mail()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.waitlist_entries e set launch_mail_at = new.sent_at where e.number = new.waitlist_number;
  return null;
end;
$$;
create trigger note_launch_mail after update of status on public.email_outbox
  for each row when (new.status = 'sent' and new.kind = 'warteliste_start' and new.waitlist_number is not null)
  execute function private.note_launch_mail();

-- ----------------------------------------------------------------------------
-- 3. Bestätigungsmail vormerken
--
-- Die Adresse tippt jemand ein, dem sie nicht gehören muss. Deshalb höchstens
-- drei Mails pro Adresse und Tag, auch über Austragen und neu Anstellen hinweg.
-- Gemerkt wird das wie beim Internetanschluss nur als Prüfsumme, einen Tag lang.
-- ----------------------------------------------------------------------------
create function private.count_waitlist_attempt(p_source text, p_window interval)
returns integer
language sql
set search_path = ''
as $$
  insert into private.waitlist_attempts as a (window_start, source)
  select
    date_bin(p_window, now(), 'epoch'::timestamptz),
    encode(sha256(convert_to(s.salt::text || p_source, 'UTF8')), 'hex')
  from private.waitlist_state s
  where s.id
  on conflict (window_start, source) do update set attempts = a.attempts + 1
  returning a.attempts;
$$;
comment on function private.count_waitlist_attempt(text, interval) is
  'Zählt einen Versuch im laufenden Zeitfenster und liefert den Stand. Gespeichert wird nur eine Prüfsumme.';

create or replace function private.limit_waitlist_attempts()
returns void
language plpgsql
set search_path = ''
as $$
begin
  if private.count_waitlist_attempt(private.client_network(), interval '10 minutes') > 40 then
    perform private.raise_error(
      'ZU_VIELE_VERSUCHE',
      'Hier haben sich gerade sehr viele angestellt. Bitte versuche es in ein paar Minuten noch einmal.'
    );
  end if;
end;
$$;

create function private.queue_waitlist_confirmation(p_number integer, p_strict boolean default true)
returns boolean
language plpgsql
set search_path = ''
as $$
declare
  v_email text;
begin
  -- Sperrt den Platz: Zwei Klicks ergeben nicht zwei Mails, und wer gerade
  -- bestätigt, bekommt keine mehr
  select e.email into v_email
  from public.waitlist_entries e
  where e.number = p_number
    and e.confirmed_at is null
    and (select s.emails_enabled from public.settings s where s.id)
  for update;
  if not found then
    return false;
  end if;

  -- Liegt noch eine im Ausgang, reicht die
  if exists (
    select 1 from public.email_outbox o
    where o.waitlist_number = p_number
      and o.kind = 'warteliste_bestaetigung'
      and o.status in ('pending', 'processing')
  ) then
    return true;
  end if;

  if private.count_waitlist_attempt('mail:' || v_email, interval '1 day') > 3 then
    if p_strict then
      perform private.raise_error(
        'ZU_VIELE_MAILS',
        'An diese Adresse gingen heute schon drei Mails. Schau auch im Spam-Ordner oder versuche es morgen noch einmal.'
      );
    end if;
    return false;
  end if;

  insert into public.email_outbox (kind, waitlist_number) values ('warteliste_bestaetigung', p_number);
  return true;
end;
$$;
comment on function private.queue_waitlist_confirmation(integer, boolean) is
  'Merkt die Bestätigungsmail vor. true = eine ist unterwegs, false = schon bestätigt oder Versand aus. Nach drei Mails am Tag ein Fehler, ohne p_strict nur false.';

-- Beim Einschalten nachholen, was bisher nie ankam. Aus- und wieder einschalten
-- hilft deshalb auch, wenn Mails wegen einer falschen Einstellung gescheitert sind.
create function private.queue_missed_waitlist_confirmations()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.queue_waitlist_mails(
    'warteliste_bestaetigung',
    array(
      select e.number
      from public.waitlist_entries e
      where e.confirmed_at is null
        and not exists (
          select 1 from public.email_outbox o
          where o.waitlist_number = e.number and o.kind = 'warteliste_bestaetigung' and o.status <> 'failed'
        )
      order by e.number
    )
  );
  return null;
end;
$$;
create trigger queue_missed_waitlist_confirmations after update of emails_enabled on public.settings
  for each row when (new.emails_enabled and not old.emails_enabled)
  execute function private.queue_missed_waitlist_confirmations();

-- ----------------------------------------------------------------------------
-- 4. Öffentliche Funktionen
-- ----------------------------------------------------------------------------
drop function public.join_waitlist(text, public.waitlist_city, text, text, integer);

create function public.join_waitlist(
  p_email text,
  p_city public.waitlist_city,
  p_figure text,
  p_locale text default 'de',
  p_invited_by integer default null
)
returns table (already_waiting boolean, token uuid, number integer, ahead integer, mail_sent boolean)
language plpgsql
security definer
set search_path = ''
as $$
#variable_conflict use_column
declare
  v_email text := lower(btrim(coalesce(p_email, '')));
  v_entry public.waitlist_entries;
begin
  if char_length(v_email) > 254 or v_email !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]{2,}$' then
    perform private.raise_error('UNGUELTIGE_EINGABE', 'Bitte gib eine gültige E-Mail-Adresse an.');
  end if;
  if p_city is null then
    perform private.raise_error('UNGUELTIGE_EINGABE', 'Bitte wähle deine Stadt.');
  end if;

  perform private.limit_waitlist_attempts();

  -- Ab hier zieht nur eine Person gleichzeitig
  perform 1 from private.waitlist_state s where s.id for update;

  -- Kein Fehler, sonst würde der Versuch oben nicht mitzählen. Nummer und Token
  -- bleiben geheim: Die Adresse könnte auch jemand anders eingetippt haben. Ist
  -- sie noch nicht bestätigt, geht die Mail mit dem Link zum Platz noch einmal raus.
  select * into v_entry from public.waitlist_entries e where e.email = v_email;
  if found then
    return query
    select true, null::uuid, null::integer, null::integer,
      private.queue_waitlist_confirmation(v_entry.number, p_strict => false);
    return;
  end if;

  update private.waitlist_state s set last_number = s.last_number + 1 where s.id;

  insert into public.waitlist_entries (number, email, city, figure, locale, invited_by)
  select
    s.last_number, v_email, p_city, p_figure, coalesce(p_locale, 'de'),
    (select e.number from public.waitlist_entries e where e.number = p_invited_by)
  from private.waitlist_state s
  where s.id
  returning * into v_entry;

  return query
  select false, v_entry.token, v_entry.number,
    (select count(*)::integer from public.waitlist_entries e where e.number < v_entry.number),
    private.queue_waitlist_confirmation(v_entry.number);
end;
$$;

comment on function public.join_waitlist is
  'Auf die Warteliste setzen. Liefert Token (Schlüssel zum eigenen Platz), Nummer, wie viele davor stehen und ob eine Bestätigungsmail unterwegs ist (mail_sent). Steht die Adresse schon drauf, nur already_waiting und mail_sent. Höchstens 40 Versuche in 10 Minuten je Internetanschluss und drei Mails pro Adresse und Tag.';

drop function public.get_waitlist_entry(uuid);

create function public.get_waitlist_entry(p_token uuid)
returns table (
  number integer,
  figure text,
  city public.waitlist_city,
  categories public.offer_category[],
  ahead integer,
  behind integer,
  invited integer,
  confirmed boolean,
  unconfirmed_email text
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    e.number, e.figure, e.city, e.categories,
    (select count(*)::integer from public.waitlist_entries o where o.number < e.number),
    (select count(*)::integer from public.waitlist_entries o where o.number > e.number),
    (select count(*)::integer from public.waitlist_entries o where o.invited_by = e.number),
    e.confirmed_at is not null,
    case
      when e.confirmed_at is null and exists (
        select 1 from public.email_outbox m
        where m.waitlist_number = e.number and m.kind = 'warteliste_bestaetigung'
      ) then e.email
    end
  from public.waitlist_entries e
  where e.token = p_token;
$$;

comment on function public.get_waitlist_entry is
  'Eigener Platz zum Token: Nummer, Figur, Stadt, Interessen, Leute davor, dahinter und über den eigenen Link dazugekommen, dazu ob die Adresse bestätigt ist. unconfirmed_email steht nur da, solange die Bestätigung aussteht (für Tippfehler). Keine Zeile, wenn es den Platz nicht (mehr) gibt.';

create function public.resend_waitlist_confirmation(p_token uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_number integer;
begin
  select e.number into v_number from public.waitlist_entries e where e.token = p_token;
  if not found then
    perform private.raise_error('WARTEPLATZ_NICHT_GEFUNDEN', 'Diesen Platz in der Schlange gibt es nicht mehr.');
  end if;
  return private.queue_waitlist_confirmation(v_number);
end;
$$;

comment on function public.resend_waitlist_confirmation is
  'Bestätigungsmail noch einmal schicken. true = ist unterwegs, false = schon bestätigt oder Versand ausgeschaltet. Nach drei Mails am Tag ZU_VIELE_MAILS.';

create function public.open_waitlist_entry(p_mail_token uuid)
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select e.token from public.waitlist_entries e where e.mail_token = p_mail_token;
$$;

comment on function public.open_waitlist_entry is
  'Tauscht den Schlüssel aus einer Mail gegen das Token zum Platz, etwa auf einem anderen Gerät. null, wenn es den Platz nicht mehr gibt. Bestätigt nichts.';

create function public.confirm_waitlist_entry(p_mail_token uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_number integer;
begin
  update public.waitlist_entries e
  set confirmed_at = coalesce(e.confirmed_at, now())
  where e.mail_token = p_mail_token
  returning e.number into v_number;
  if not found then
    perform private.raise_error('WARTEPLATZ_NICHT_GEFUNDEN', 'Diesen Platz in der Schlange gibt es nicht mehr.');
  end if;

  -- Was noch im Ausgang liegt, braucht niemand mehr
  delete from public.email_outbox o
  where o.waitlist_number = v_number and o.kind = 'warteliste_bestaetigung' and o.status = 'pending';
end;
$$;

comment on function public.confirm_waitlist_entry is
  'Adresse bestätigen, mit dem Schlüssel aus der Mail. Erst nach einem Klick aufrufen, nicht schon beim Öffnen: Virenscanner öffnen Links in Mails von selbst. Mehrmals bestätigen ist kein Fehler.';

-- ----------------------------------------------------------------------------
-- 5. Admin
-- ----------------------------------------------------------------------------
create function private.waiting_for_launch_mail()
returns setof integer
language sql
stable
set search_path = ''
as $$
  select e.number
  from public.waitlist_entries e
  where e.confirmed_at is not null
    and e.launch_mail_at is null
    and not exists (
      select 1 from public.email_outbox o
      where o.waitlist_number = e.number and o.kind = 'warteliste_start' and o.status <> 'failed'
    );
$$;
comment on function private.waiting_for_launch_mail() is
  'Nummern mit bestätigter Adresse, die noch keine Mail zum Start haben und auch keine im Ausgang.';

create function public.send_launch_mails(p_limit integer default null)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.require_admin();

  if p_limit < 1 then
    perform private.raise_error('UNGUELTIGE_EINGABE', 'Bitte gib an, wie viele Mails rausgehen sollen.');
  end if;
  if not exists (select 1 from public.settings s where s.id and s.emails_enabled) then
    perform private.raise_error('VERSAND_NICHT_MOEGLICH', 'Der Versand von E-Mails ist ausgeschaltet.');
  end if;
  if not exists (select 1 from public.settings s where s.id and s.launch_at <= now()) then
    perform private.raise_error('VERSAND_NICHT_MOEGLICH', 'Die Mail geht erst raus, wenn der Start erreicht ist.');
  end if;

  return private.queue_waitlist_mails(
    'warteliste_start',
    array(select w.number from private.waiting_for_launch_mail() w (number) order by w.number limit p_limit)
  );
end;
$$;

comment on function public.send_launch_mails is
  'Nur Admin: Mail zum Start an alle mit bestätigter Adresse vormerken, vorn in der Schlange zuerst. p_limit begrenzt die Zahl, der nächste Aufruf macht dahinter weiter. Niemand bekommt sie zweimal. Geht erst ab settings.launch_at und bei eingeschaltetem Versand (sonst VERSAND_NICHT_MOEGLICH). Gibt zurück, wie viele vorgemerkt wurden.';

create function public.send_waitlist_test_mails()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_admin uuid := private.require_admin();
begin
  insert into public.email_outbox (kind, recipient_user_id, payload) values
    ('warteliste_bestaetigung', v_admin, '{"number": 42, "test": true}'),
    ('warteliste_start', v_admin, '{"number": 42, "test": true}');
end;
$$;

comment on function public.send_waitlist_test_mails is
  'Nur Admin: beide Mails der Warteliste als Probe an die eigene Adresse, auch bei ausgeschaltetem Versand.';

create or replace function public.get_waitlist_metrics()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform private.require_admin();

  return (
    select jsonb_build_object(
      'people', count(*),
      'confirmed', count(e.confirmed_at),
      'invited', count(e.invited_by),
      'last_24h', count(*) filter (where e.created_at > now() - interval '24 hours'),
      'by_city', (
        select jsonb_object_agg(c.city, (select count(*) from public.waitlist_entries o where o.city = c.city))
        from unnest(enum_range(null::public.waitlist_city)) c (city)
      ),
      'by_category', (
        select jsonb_object_agg(
          c.category, (select count(*) from public.waitlist_entries o where c.category = any (o.categories))
        )
        from unnest(enum_range(null::public.offer_category)) c (category)
      ),
      'launch_mails', jsonb_build_object(
        'sent', count(e.launch_mail_at),
        'queued', (
          select count(*) from public.email_outbox o
          where o.kind = 'warteliste_start' and o.waitlist_number is not null and o.status in ('pending', 'processing')
        ),
        'missing', (select count(*) from private.waiting_for_launch_mail())
      )
    )
    from public.waitlist_entries e
  );
end;
$$;

comment on function public.get_waitlist_metrics is
  'Nur Admin: Zahlen zur Warteliste (people, confirmed, invited, last_24h, by_city, by_category) und zum Stand der Mail zum Start (launch_mails: sent, queued, missing). Die Einträge selbst liest der Admin direkt aus waitlist_entries.';

-- ----------------------------------------------------------------------------
-- 6. Worker (nur service_role)
--
-- An die Warteliste gehen viele Mails auf einmal. Ist das Tageslimit des
-- Versanddienstes erreicht, versuchen sie es zwei Wochen lang weiter, höchstens
-- zwei Stunden auseinander, statt nach acht Versuchen aufzugeben. Die Mail zum
-- Start lässt alle anderen vor.
-- ----------------------------------------------------------------------------
create or replace function public.claim_email_batch(p_limit integer default 20)
returns table (
  outbox_id bigint,
  kind public.email_kind,
  email text,
  locale text,
  first_name text,
  payload jsonb,
  attempts integer
)
language plpgsql
security definer
set search_path = ''
as $$
#variable_conflict use_column
begin
  update public.email_outbox o
  set status = 'failed',
      last_error = case
        when o.status = 'processing' and o.attempts >= 8 and o.waitlist_number is null then 'ABGEBROCHEN'
        when o.recipient_user_id is not null and not exists (
          select 1 from auth.users u
          where u.id = o.recipient_user_id and u.email <> '' and u.email_confirmed_at is not null
        ) then 'KEINE_ADRESSE'
        else 'ZU_SPAET'
      end
  where o.status in ('pending', 'processing')
    and o.next_attempt_at <= now()
    and (
      (o.status = 'processing' and o.attempts >= 8 and o.waitlist_number is null)
      or o.created_at <= now() - case when o.waitlist_number is null then interval '3 days' else interval '14 days' end
      or (o.kind = 'angebot_abgesagt' and (o.payload ->> 'ends_at')::timestamptz <= now())
      or (
        o.recipient_user_id is not null
        and not exists (
          select 1 from auth.users u
          where u.id = o.recipient_user_id and u.email <> '' and u.email_confirmed_at is not null
        )
      )
    );

  return query
  with picked as (
    select o.id
    from public.email_outbox o
    where o.status in ('pending', 'processing') and o.next_attempt_at <= now()
    order by (o.kind = 'warteliste_start'), o.next_attempt_at, o.id
    limit greatest(1, least(coalesce(p_limit, 20), 100))
    for update skip locked
  ),
  claimed as (
    update public.email_outbox o
    set status = 'processing', attempts = o.attempts + 1, next_attempt_at = now() + interval '10 minutes'
    from picked
    where o.id = picked.id
    returning o.id, o.kind, o.recipient_user_id, o.waitlist_number, o.payload, o.attempts
  )
  select
    c.id, c.kind, coalesce(w.email, u.email::text),
    case when coalesce(w.locale, u.raw_user_meta_data ->> 'locale') = 'en' then 'en' else 'de' end,
    p.first_name,
    case
      when w.number is null then c.payload
      else c.payload || jsonb_build_object('number', w.number, 'mail_token', w.mail_token)
    end,
    c.attempts
  from claimed c
  left join auth.users u on u.id = c.recipient_user_id
  left join public.profiles p on p.id = c.recipient_user_id
  left join public.waitlist_entries w on w.number = c.waitlist_number
  order by c.id;
end;
$$;
comment on function public.claim_email_batch(integer) is
  'Worker (send-email): holt bis zu p_limit fällige E-Mails mit Adresse und Sprache, die Mail zum Start zuletzt. Bei der Warteliste stehen Nummer und mail_token im payload. Nur service_role.';

create or replace function public.finish_email_batch(
  p_sent_ids bigint[] default '{}',
  p_failed jsonb default '[]'::jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_sent integer;
  v_retry integer;
  v_failed integer;
begin
  if jsonb_typeof(coalesce(p_failed, '[]'::jsonb)) <> 'array' then
    raise exception 'UNGUELTIGE_EINGABE';
  end if;

  update public.email_outbox o
  set status = 'sent', sent_at = now(), last_error = null
  where o.id = any(coalesce(p_sent_ids, '{}')) and o.status = 'processing';
  get diagnostics v_sent = row_count;

  with failures as (
    select distinct on ((e ->> 'id')::bigint)
      (e ->> 'id')::bigint as id,
      left(coalesce(nullif(e ->> 'error', ''), 'UNBEKANNT'), 200) as error,
      coalesce((e ->> 'retry')::boolean, true) as retry
    from jsonb_array_elements(coalesce(p_failed, '[]'::jsonb)) e
    where e ->> 'id' is not null
  ),
  updated as (
    update public.email_outbox o
    set status = case
          when f.retry and (o.attempts < 8 or o.waitlist_number is not null) then 'pending'
          else 'failed'
        end::public.notification_status,
        last_error = f.error,
        next_attempt_at = now() + make_interval(mins =>
          case
            when o.waitlist_number is not null and o.attempts >= 4 then 120
            else 2 * o.attempts * o.attempts * o.attempts
          end
        )
    from failures f
    where o.id = f.id and o.status = 'processing'
    returning o.status
  )
  select count(*) filter (where status = 'pending')::integer, count(*) filter (where status = 'failed')::integer
  into v_retry, v_failed
  from updated;

  return jsonb_build_object('sent', v_sent, 'retry', v_retry, 'failed', v_failed);
end;
$$;
comment on function public.finish_email_batch(bigint[], jsonb) is
  'Worker (send-email): markiert E-Mails als verschickt oder fehlgeschlagen (mit wachsendem Abstand, an die Warteliste höchstens zwei Stunden). Nur service_role.';

-- ----------------------------------------------------------------------------
-- 7. Aufräumen: zusätzlich Plätze ohne bestätigte Adresse
-- ----------------------------------------------------------------------------
create or replace function private.run_cleanup()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_cron integer;
  v_outbox integer;
  v_emails integer;
  v_views integer;
  v_attempts integer;
  v_unconfirmed integer;
  v_waitlist integer;
begin
  delete from cron.job_run_details d where d.end_time < now() - interval '7 days';
  get diagnostics v_cron = row_count;

  -- Erledigte Benachrichtigungen. Doppelte entstehen dadurch nicht: Erinnerungen
  -- gibt es nur vor dem Termin, Absagen und neue Angebote nur im Moment selbst.
  delete from public.notification_outbox o
  where o.status in ('sent', 'failed') and o.created_at < now() - interval '30 days';
  get diagnostics v_outbox = row_count;

  -- Sieben Tage nach der letzten Bestätigungsmail ist der Platz weg. Kam noch
  -- keine Mail an (Versand aus oder gestört), bleibt er stehen. Muss vor dem
  -- Leeren des Ausgangs laufen, dort steht, wann die Mail rausging.
  delete from public.waitlist_entries w
  where w.confirmed_at is null
    and (
      select max(o.sent_at) from public.email_outbox o
      where o.waitlist_number = w.number and o.kind = 'warteliste_bestaetigung'
    ) < now() - interval '7 days'
    and not exists (
      select 1 from public.email_outbox o
      where o.waitlist_number = w.number and o.kind = 'warteliste_bestaetigung' and o.status in ('pending', 'processing')
    );
  get diagnostics v_unconfirmed = row_count;

  delete from public.email_outbox o
  where o.status in ('sent', 'failed') and o.created_at < now() - interval '30 days';
  get diagnostics v_emails = row_count;

  -- Wer hat sich was angesehen? Nach 90 Tagen zählt nur noch die Zahl.
  update public.events e set user_id = null
  where e.type = 'angebot_angesehen'
    and e.user_id is not null
    and e.created_at < now() - interval '90 days';
  get diagnostics v_views = row_count;

  delete from private.waitlist_attempts a where a.window_start < now() - interval '1 day';
  get diagnostics v_attempts = row_count;

  -- Ohne Startdatum ist die Bedingung null, dann bleibt alles stehen
  delete from public.waitlist_entries w
  where (select s.launch_at from public.settings s where s.id) < now() - interval '3 months';
  get diagnostics v_waitlist = row_count;

  return jsonb_build_object(
    'cron_runs', v_cron,
    'notifications', v_outbox,
    'emails', v_emails,
    'views_anonymized', v_views,
    'waitlist_attempts', v_attempts,
    'waitlist_unconfirmed', v_unconfirmed,
    'waitlist_entries', v_waitlist
  );
end;
$$;

comment on function private.run_cleanup() is
  'pg_cron, nachts: löscht Cron-Protokoll älter als 7 Tage, erledigte Benachrichtigungen und E-Mails älter als 30 Tage, Prüfsummen der Warteliste älter als 1 Tag und Plätze, deren Adresse 7 Tage nach der Mail nicht bestätigt ist. Anonymisiert Angebotsaufrufe älter als 90 Tage. Drei Monate nach settings.launch_at wird die ganze Warteliste gelöscht.';

-- ----------------------------------------------------------------------------
-- Rechte (create or replace behält die bisherigen)
-- ----------------------------------------------------------------------------
revoke all on function private.queue_waitlist_mails(public.email_kind, integer[]) from public;
revoke all on function private.note_launch_mail() from public;
revoke all on function private.count_waitlist_attempt(text, interval) from public;
revoke all on function private.queue_waitlist_confirmation(integer, boolean) from public;
revoke all on function private.queue_missed_waitlist_confirmations() from public;
revoke all on function private.waiting_for_launch_mail() from public;

revoke all on function public.join_waitlist(text, public.waitlist_city, text, text, integer) from public;
revoke all on function public.get_waitlist_entry(uuid) from public;
revoke all on function public.resend_waitlist_confirmation(uuid) from public;
revoke all on function public.open_waitlist_entry(uuid) from public;
revoke all on function public.confirm_waitlist_entry(uuid) from public;
revoke all on function public.send_launch_mails(integer) from public;
revoke all on function public.send_waitlist_test_mails() from public;

grant execute on function public.join_waitlist(text, public.waitlist_city, text, text, integer) to anon, authenticated;
grant execute on function public.get_waitlist_entry(uuid) to anon, authenticated;
grant execute on function public.resend_waitlist_confirmation(uuid) to anon, authenticated;
grant execute on function public.open_waitlist_entry(uuid) to anon, authenticated;
grant execute on function public.confirm_waitlist_entry(uuid) to anon, authenticated;
grant execute on function public.send_launch_mails(integer) to authenticated;
grant execute on function public.send_waitlist_test_mails() to authenticated;
