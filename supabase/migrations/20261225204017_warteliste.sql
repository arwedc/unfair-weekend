-- ============================================================================
-- Warteliste vor dem Start
--
-- Auf der Startseite stellt man sich mit der E-Mail-Adresse an, zieht eine
-- Nummer und steht als kleine Figur in der Schlange. Dazu ein Startdatum für
-- den Countdown.
--
-- 1. settings.launch_at und set_launch_at (Admin)
-- 2. waitlist_entries: ein Platz pro E-Mail-Adresse
-- 3. Begrenzung je Internetanschluss, ohne IP-Adressen zu speichern
-- 4. Öffentliche Funktionen: Stand, Figuren, anstellen, eigener Platz, austragen
-- 5. Admin: Kennzahlen und Eintrag entfernen
-- 6. Aufräumen (run_cleanup ergänzt)
--
-- Nur Neues. Ersetzt wird allein run_cleanup (gleiches Verhalten, ergänzt).
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Startdatum
-- ----------------------------------------------------------------------------
alter table public.settings add column launch_at timestamptz;

comment on column public.settings.launch_at is
  'Start von Kiepn für den Countdown auf der Startseite. null = steht noch nicht fest. Ändern nur per set_launch_at (Admin).';

create function public.set_launch_at(p_launch_at timestamptz default null)
returns timestamptz
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := private.require_admin();
begin
  update public.settings s set launch_at = p_launch_at, updated_by = v_uid where s.id;
  return p_launch_at;
end;
$$;

comment on function public.set_launch_at is
  'Nur Admin: Start für den Countdown auf der Startseite setzen. null nimmt ihn zurück.';

-- ----------------------------------------------------------------------------
-- 2. Plätze
--
-- Die Nummer wird einmal gezogen und bleibt, auch wenn jemand davor austritt.
-- Öffentlich sind nur Nummer, Figur und die erste Lieblingskategorie. E-Mail und
-- Stadt liest nur der Admin, das Token niemand: Es ist der Schlüssel zum eigenen
-- Platz und liegt nur im Browser, der sich angestellt hat.
-- ----------------------------------------------------------------------------
create type public.waitlist_city as enum ('muenster', 'koeln', 'andere');

create table public.waitlist_entries (
  number integer primary key,
  token uuid not null unique default gen_random_uuid(),
  email text not null unique
    check (
      char_length(email) <= 254
      and email = lower(email)
      and email ~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]{2,}$'
    ),
  city public.waitlist_city not null,
  -- Aussehen als kurzer Code, die Bedeutung kennt nur die Website
  figure text not null check (figure ~ '^[0-9a-z]{4,12}$'),
  categories public.offer_category[] not null default '{}' check (cardinality(categories) <= 6),
  locale text not null default 'de' check (locale in ('de', 'en')),
  invited_by integer references public.waitlist_entries (number) on delete set null,
  created_at timestamptz not null default now()
);

comment on table public.waitlist_entries is
  'Warteliste vor dem Start, ein Platz pro E-Mail-Adresse. Geschrieben wird nur über RPCs, lesen darf nur der Admin.';
comment on column public.waitlist_entries.number is 'Gezogene Nummer, fortlaufend. Wird nicht neu vergeben.';
comment on column public.waitlist_entries.token is 'Schlüssel zum eigenen Platz (get_/update_waitlist_entry, leave_waitlist). Für niemanden lesbar.';
comment on column public.waitlist_entries.figure is 'Aussehen der Figur in der Schlange (apps/web, lib/queue/look.ts).';
comment on column public.waitlist_entries.categories is 'Interessen in der gewählten Reihenfolge. Die erste trägt die Figur in der Hand.';
comment on column public.waitlist_entries.locale is 'Sprache für die Mail zum Start.';
comment on column public.waitlist_entries.invited_by is 'Nummer der Person, deren Link benutzt wurde.';

create index waitlist_entries_invited_by_idx on public.waitlist_entries (invited_by);

alter table public.waitlist_entries enable row level security;
revoke all on table public.waitlist_entries from anon, authenticated;
-- Alle Spalten außer token
grant select (number, email, city, figure, categories, locale, invited_by, created_at)
  on table public.waitlist_entries to authenticated;

create policy "waitlist_entries: Admin liest" on public.waitlist_entries
  for select to authenticated
  using ((select private.is_admin()));

-- Zähler statt Sequenz: Eine Sequenz verliert Nummern bei jedem abgebrochenen
-- Versuch (und bei jedem Testlauf), hier geht keine verloren. Die Zeile dient
-- zugleich als Sperre, es zieht immer nur eine Person.
create table private.waitlist_state (
  id boolean primary key default true check (id),
  last_number integer not null default 0 check (last_number >= 0),
  -- Zusatz für die Prüfsummen in waitlist_attempts
  salt uuid not null default gen_random_uuid()
);
insert into private.waitlist_state default values;
alter table private.waitlist_state enable row level security;

-- ----------------------------------------------------------------------------
-- 3. Begrenzung je Internetanschluss
--
-- Anstellen geht ohne Konto, deshalb höchstens 40 Versuche in 10 Minuten je
-- Anschluss. Die Zahl ist bewusst hoch: In einem Hörsaal oder Café teilen sich
-- viele Leute eine Adresse. Gespeichert wird nur eine Prüfsumme, run_cleanup
-- löscht sie nach einem Tag.
-- ----------------------------------------------------------------------------
create table private.waitlist_attempts (
  window_start timestamptz not null,
  source text not null,
  attempts integer not null default 1,
  primary key (window_start, source)
);
alter table private.waitlist_attempts enable row level security;

-- Netz der anfragenden Person. cf-connecting-ip setzt der Vorbau von Supabase,
-- x-forwarded-for ließe sich fälschen und ist nur der Notnagel. Bei IPv6 zählt
-- das /64-Netz, weil ein Anschluss beliebig viele Adressen darin hat.
create function private.client_network()
returns text
language plpgsql
stable
set search_path = ''
as $$
declare
  v_headers json;
  v_ip inet;
begin
  v_headers := nullif(current_setting('request.headers', true), '')::json;
  v_ip := btrim(coalesce(
    v_headers ->> 'cf-connecting-ip',
    split_part(v_headers ->> 'x-forwarded-for', ',', 1)
  ))::inet;
  return coalesce(
    host(network(set_masklen(v_ip, case when family(v_ip) = 6 then 64 else 32 end))),
    'unbekannt'
  );
exception when others then
  return 'unbekannt';
end;
$$;

create function private.limit_waitlist_attempts()
returns void
language plpgsql
set search_path = ''
as $$
declare
  v_source text := private.client_network();
  v_attempts integer;
begin
  select encode(sha256(convert_to(s.salt::text || v_source, 'UTF8')), 'hex') into v_source
  from private.waitlist_state s
  where s.id;

  insert into private.waitlist_attempts as a (window_start, source)
  values (date_bin('10 minutes', now(), 'epoch'::timestamptz), v_source)
  on conflict (window_start, source) do update set attempts = a.attempts + 1
  returning a.attempts into v_attempts;

  if v_attempts > 40 then
    perform private.raise_error(
      'ZU_VIELE_VERSUCHE',
      'Hier haben sich gerade sehr viele angestellt. Bitte versuche es in ein paar Minuten noch einmal.'
    );
  end if;
end;
$$;

-- ----------------------------------------------------------------------------
-- 4. Öffentliche Funktionen
-- ----------------------------------------------------------------------------
create function public.get_waitlist_status()
returns table (
  launch_at timestamptz,
  people integer,
  people_muenster integer,
  people_koeln integer,
  next_number integer,
  partners integer
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    s.launch_at,
    w.people,
    w.people_muenster,
    w.people_koeln,
    st.last_number + 1,
    -- Nur wer selbst dabei ist: freigeschaltet und mit eigenem Zugang
    (
      select count(distinct l.company_id)::integer
      from public.locations l
      where l.status = 'approved' and l.account_user_id is not null
    )
  from public.settings s
  cross join private.waitlist_state st
  cross join (
    select
      count(*)::integer as people,
      count(*) filter (where e.city = 'muenster')::integer as people_muenster,
      count(*) filter (where e.city = 'koeln')::integer as people_koeln
    from public.waitlist_entries e
  ) w
  where s.id and st.id;
$$;

comment on function public.get_waitlist_status is
  'Stand für die Startseite, eine Zeile: Start (null = offen), Leute in der Schlange, davon Münster und Köln, nächste Nummer, Partnerunternehmen (freigeschaltet und mit eigenem Zugang).';

create function public.list_waitlist_figures()
returns table (number integer, figure text, category public.offer_category)
language sql
stable
security definer
set search_path = ''
as $$
  select f.number, f.figure, f.category
  from (
    (
      select e.number, e.figure, e.categories[1] as category
      from public.waitlist_entries e order by e.number limit 120
    )
    union
    (
      select e.number, e.figure, e.categories[1]
      from public.waitlist_entries e order by e.number desc limit 240
    )
  ) f
  order by f.number;
$$;

comment on function public.list_waitlist_figures is
  'Figuren für die Schlange auf der Startseite: die ersten 120 und die letzten 240, nach Nummer. Ohne E-Mail und Stadt.';

create function public.get_waitlist_figure(p_number integer)
returns table (number integer, figure text, category public.offer_category)
language sql
stable
security definer
set search_path = ''
as $$
  select e.number, e.figure, e.categories[1]
  from public.waitlist_entries e
  where e.number = p_number;
$$;

comment on function public.get_waitlist_figure is
  'Eine Figur zur Nummer, für Einladungslinks. Gleiche Angaben wie list_waitlist_figures, keine Zeile bei unbekannter Nummer.';

create function public.join_waitlist(
  p_email text,
  p_city public.waitlist_city,
  p_figure text,
  p_locale text default 'de',
  p_invited_by integer default null
)
returns table (already_waiting boolean, token uuid, number integer, ahead integer)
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
  -- bleiben geheim: Die Adresse könnte auch jemand anders eingetippt haben.
  if exists (select 1 from public.waitlist_entries e where e.email = v_email) then
    return query select true, null::uuid, null::integer, null::integer;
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
    (select count(*)::integer from public.waitlist_entries e where e.number < v_entry.number);
end;
$$;

comment on function public.join_waitlist is
  'Auf die Warteliste setzen. Liefert Token (Schlüssel zum eigenen Platz), Nummer und wie viele davor stehen. Steht die Adresse schon drauf, nur already_waiting = true. Höchstens 40 Versuche in 10 Minuten je Internetanschluss.';

create function public.get_waitlist_entry(p_token uuid)
returns table (
  number integer,
  figure text,
  city public.waitlist_city,
  categories public.offer_category[],
  ahead integer,
  behind integer,
  invited integer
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
    (select count(*)::integer from public.waitlist_entries o where o.invited_by = e.number)
  from public.waitlist_entries e
  where e.token = p_token;
$$;

comment on function public.get_waitlist_entry is
  'Eigener Platz zum Token: Nummer, Figur, Stadt, Interessen, Leute davor, dahinter und über den eigenen Link dazugekommen. Keine Zeile, wenn es den Platz nicht (mehr) gibt.';

create function public.update_waitlist_entry(
  p_token uuid,
  p_figure text default null,
  p_categories public.offer_category[] default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.waitlist_entries e
  set figure = coalesce(p_figure, e.figure),
      categories = case
        when p_categories is null then e.categories
        else coalesce(
          (
            -- Doppelte raus, Reihenfolge bleibt
            select array_agg(c.category order by c.position)
            from (
              select u.category, min(u.position) as position
              from unnest(p_categories) with ordinality u (category, position)
              where u.category is not null
              group by u.category
            ) c
          ),
          '{}'
        )
      end
  where e.token = p_token;
  if not found then
    perform private.raise_error('WARTEPLATZ_NICHT_GEFUNDEN', 'Diesen Platz in der Schlange gibt es nicht mehr.');
  end if;
end;
$$;

comment on function public.update_waitlist_entry is
  'Eigene Figur und/oder Interessen ändern (null = unverändert). Die erste Kategorie hält die Figur in der Hand.';

create function public.leave_waitlist(p_token uuid)
returns void
language sql
security definer
set search_path = ''
as $$
  delete from public.waitlist_entries e where e.token = p_token;
$$;

comment on function public.leave_waitlist is
  'Eigenen Platz aufgeben. Löscht den ganzen Eintrag samt E-Mail-Adresse. Kein Fehler, wenn es ihn nicht mehr gibt.';

-- ----------------------------------------------------------------------------
-- 5. Admin
-- ----------------------------------------------------------------------------
create function public.get_waitlist_metrics()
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
      )
    )
    from public.waitlist_entries e
  );
end;
$$;

comment on function public.get_waitlist_metrics is
  'Nur Admin: Zahlen zur Warteliste (people, invited, last_24h, by_city, by_category). Die Einträge selbst liest der Admin direkt aus waitlist_entries.';

create function public.remove_waitlist_entry(p_number integer)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.require_admin();

  delete from public.waitlist_entries e where e.number = p_number;
  if not found then
    perform private.raise_error('WARTEPLATZ_NICHT_GEFUNDEN', 'Diesen Platz in der Schlange gibt es nicht mehr.');
  end if;
end;
$$;

comment on function public.remove_waitlist_entry is
  'Nur Admin: Eintrag samt E-Mail-Adresse löschen, z. B. auf Wunsch per Mail oder bei Unfug.';

-- ----------------------------------------------------------------------------
-- 6. Aufräumen: zusätzlich die Prüfsummen aus waitlist_attempts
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
  v_views integer;
  v_attempts integer;
begin
  delete from cron.job_run_details d where d.end_time < now() - interval '7 days';
  get diagnostics v_cron = row_count;

  -- Erledigte Benachrichtigungen. Doppelte entstehen dadurch nicht: Erinnerungen
  -- gibt es nur vor dem Termin, Absagen und neue Angebote nur im Moment selbst.
  delete from public.notification_outbox o
  where o.status in ('sent', 'failed') and o.created_at < now() - interval '30 days';
  get diagnostics v_outbox = row_count;

  -- Wer hat sich was angesehen? Nach 90 Tagen zählt nur noch die Zahl.
  update public.events e set user_id = null
  where e.type = 'angebot_angesehen'
    and e.user_id is not null
    and e.created_at < now() - interval '90 days';
  get diagnostics v_views = row_count;

  delete from private.waitlist_attempts a where a.window_start < now() - interval '1 day';
  get diagnostics v_attempts = row_count;

  return jsonb_build_object(
    'cron_runs', v_cron,
    'notifications', v_outbox,
    'views_anonymized', v_views,
    'waitlist_attempts', v_attempts
  );
end;
$$;

comment on function private.run_cleanup() is
  'pg_cron, nachts: löscht Cron-Protokoll älter als 7 Tage, erledigte Benachrichtigungen älter als 30 Tage und Prüfsummen der Warteliste älter als 1 Tag, anonymisiert Angebotsaufrufe älter als 90 Tage.';

-- ----------------------------------------------------------------------------
-- Rechte
-- ----------------------------------------------------------------------------
revoke all on function private.client_network() from public;
revoke all on function private.limit_waitlist_attempts() from public;
revoke all on function public.set_launch_at(timestamptz) from public;
revoke all on function public.get_waitlist_status() from public;
revoke all on function public.list_waitlist_figures() from public;
revoke all on function public.get_waitlist_figure(integer) from public;
revoke all on function public.join_waitlist(text, public.waitlist_city, text, text, integer) from public;
revoke all on function public.get_waitlist_entry(uuid) from public;
revoke all on function public.update_waitlist_entry(uuid, text, public.offer_category[]) from public;
revoke all on function public.leave_waitlist(uuid) from public;
revoke all on function public.get_waitlist_metrics() from public;
revoke all on function public.remove_waitlist_entry(integer) from public;

grant execute on function public.get_waitlist_status() to anon, authenticated;
grant execute on function public.list_waitlist_figures() to anon, authenticated;
grant execute on function public.get_waitlist_figure(integer) to anon, authenticated;
grant execute on function public.join_waitlist(text, public.waitlist_city, text, text, integer) to anon, authenticated;
grant execute on function public.get_waitlist_entry(uuid) to anon, authenticated;
grant execute on function public.update_waitlist_entry(uuid, text, public.offer_category[]) to anon, authenticated;
grant execute on function public.leave_waitlist(uuid) to anon, authenticated;

grant execute on function public.set_launch_at(timestamptz) to authenticated;
grant execute on function public.get_waitlist_metrics() to authenticated;
grant execute on function public.remove_waitlist_entry(integer) to authenticated;
