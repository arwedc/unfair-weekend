-- ============================================================================
-- E-Mails bei Entscheidungen und Absagen
--
-- Aufgebaut wie der Push-Versand: Trigger legen Zeilen in email_outbox, ein
-- Cron-Job ruft jede Minute die Edge Function send-email auf, die holt sie ab
-- und meldet das Ergebnis zurück. Die Texte stehen in der Function.
--
-- Solange settings.emails_enabled aus ist, entsteht keine einzige Zeile. Das
-- bleibt so, bis ein Versanddienst eingerichtet ist (docs/E-MAILS.md).
--
-- Dazu: Der Admin kann ein Konto sperren (block_user). Bisher gab es Sperren
-- nur automatisch nach No-Shows.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Schalter und Warteschlange
-- ----------------------------------------------------------------------------
alter table public.settings add column emails_enabled boolean not null default false;
comment on column public.settings.emails_enabled is
  'E-Mails verschicken? Ändern nur per set_emails_enabled (Admin). Aus = es werden auch keine vorgemerkt.';

create type public.email_kind as enum (
  'antrag_neu',
  'standort_freigeschaltet',
  'standort_abgelehnt',
  'angebot_entfernt',
  'angebot_abgesagt',
  'bewertung_gemeldet',
  'bewertung_ausgeblendet',
  'meldung_bearbeitet',
  'konto_gesperrt',
  'test'
);

create table public.email_outbox (
  id bigint generated always as identity primary key,
  kind public.email_kind not null,
  recipient_user_id uuid not null references auth.users (id) on delete cascade,
  payload jsonb not null default '{}'::jsonb,
  status public.notification_status not null default 'pending',
  attempts integer not null default 0 check (attempts >= 0),
  last_error text,
  next_attempt_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  sent_at timestamptz
);
comment on table public.email_outbox is
  'Ausstehende E-Mails. Die Adresse steht nicht hier, sondern wird beim Abholen aus auth.users gelesen. Zugriff nur über RPCs.';
comment on column public.email_outbox.payload is
  'Daten für den Text (Name des Standorts, Titel, Grund …), keine Kontaktdaten anderer Personen.';

create index email_outbox_open_idx on public.email_outbox (next_attempt_at) where status in ('pending', 'processing');
create index email_outbox_recipient_idx on public.email_outbox (recipient_user_id);

alter table public.email_outbox enable row level security;
revoke all on table public.email_outbox from anon, authenticated;

create function private.queue_email(p_kind public.email_kind, p_user_id uuid, p_payload jsonb)
returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.email_outbox (kind, recipient_user_id, payload)
  select p_kind, u.id, jsonb_strip_nulls(p_payload)
  from auth.users u
  where u.id = p_user_id
    and (select s.emails_enabled from public.settings s where s.id);
$$;
comment on function private.queue_email(public.email_kind, uuid, jsonb) is
  'Merkt eine E-Mail vor, wenn der Versand eingeschaltet ist und es das Konto gibt.';

create function private.queue_email_to_admins(p_kind public.email_kind, p_payload jsonb)
returns void
language sql
security definer
set search_path = ''
as $$
  select private.queue_email(p_kind, p.id, p_payload)
  from public.profiles p
  where p.role = 'admin';
$$;

-- ----------------------------------------------------------------------------
-- 2. Sperre durch den Admin
--
-- Eigene Spalten, damit No-Shows und deren Rücknahme sie nicht verkürzen oder
-- aufheben. blocked_until bleibt die eine Stelle, die alle Prüfungen lesen: Der
-- Trigger hält sie mindestens so lang wie die Sperre des Admins.
-- ----------------------------------------------------------------------------
alter table public.profiles
  add column admin_blocked_until timestamptz,
  add column admin_block_reason text check (char_length(admin_block_reason) between 1 and 500);
comment on column public.profiles.admin_blocked_until is
  'Sperre durch den Admin (block_user). null = keine. No-Show-Sperren stehen nur in blocked_until.';
comment on column public.profiles.admin_block_reason is 'Begründung der Sperre, geht per E-Mail an die Person.';

create function private.keep_admin_block()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.admin_blocked_until > now() then
    new.blocked_until := greatest(new.blocked_until, new.admin_blocked_until);
    -- undo_no_show rechnet damit, dass jede laufende Sperre von No-Shows kommt
    new.no_show_count := greatest(new.no_show_count, 0);
  end if;
  return new;
end;
$$;
create trigger keep_admin_block before update on public.profiles
  for each row execute function private.keep_admin_block();

create function public.block_user(p_user_id uuid, p_reason text, p_days integer)
returns timestamptz
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_reason text := nullif(btrim(coalesce(p_reason, '')), '');
  v_role public.app_role;
  v_until timestamptz;
begin
  perform private.require_admin();

  if v_reason is null or char_length(v_reason) > 500 then
    perform private.raise_error('UNGUELTIGE_EINGABE', 'Bitte eine Begründung mit höchstens 500 Zeichen angeben.');
  end if;
  if p_days is null or p_days not between 1 and 3650 then
    perform private.raise_error('UNGUELTIGE_EINGABE', 'Dauer: 1 bis 3650 Tage.');
  end if;

  select p.role into v_role from public.profiles p where p.id = p_user_id for update;
  if not found then
    perform private.raise_error('KEIN_PROFIL', 'Dieses Konto gibt es nicht.');
  end if;
  if v_role <> 'nutzer' then
    perform private.raise_error('STATUS_UNGUELTIG', 'Nur Gäste lassen sich so sperren. Partner sperrst du über den Standort.');
  end if;

  v_until := now() + make_interval(days => p_days);
  update public.profiles p
  set admin_blocked_until = v_until,
      admin_block_reason = v_reason,
      -- Eine laufende No-Show-Sperre bleibt, eine frühere Admin-Sperre wird ersetzt
      blocked_until = case when p.block_no_shows > 0 then greatest(p.blocked_until, v_until) else v_until end
  where p.id = p_user_id
  returning p.blocked_until into v_until;
  return v_until;
end;
$$;
comment on function public.block_user is
  'Nur Admin: sperrt einen Gast für 1–3650 Tage. Begründung ist Pflicht und geht per E-Mail an die Person. Gesperrte holen keine Codes und schreiben keine Bewertungen. Gibt das Ende der Sperre zurück. Aufheben mit unblock_user.';

create or replace function public.unblock_user(p_user_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.require_admin();

  update public.profiles p
  set blocked_until = null, block_no_shows = 0, no_show_count = 0, no_show_reset_at = now(),
      admin_blocked_until = null, admin_block_reason = null
  where p.id = p_user_id;
  if not found then
    perform private.raise_error('KEIN_PROFIL', 'Dieses Konto gibt es nicht.');
  end if;
end;
$$;

-- Wer nur wegen No-Shows gesperrt ist, darf weiter bewerten
create function private.reviews_check_block()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if exists (select 1 from public.profiles p where p.id = new.user_id and p.admin_blocked_until > now()) then
    perform private.raise_error('GESPERRT', 'Dein Konto ist gesperrt.');
  end if;
  return new;
end;
$$;
create trigger reviews_check_block before insert on public.reviews
  for each row execute function private.reviews_check_block();

-- ----------------------------------------------------------------------------
-- 3. Trigger: Wann entsteht welche E-Mail?
-- ----------------------------------------------------------------------------

-- Neuer Antrag → Admins, Entscheidung → Partner
create function private.email_on_location()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.status = 'pending' then
    perform private.queue_email_to_admins(
      'antrag_neu', jsonb_build_object('location_name', new.name, 'city', new.city)
    );
  elsif tg_op = 'UPDATE' and new.status = 'approved' then
    perform private.queue_email(
      'standort_freigeschaltet', new.account_user_id, jsonb_build_object('location_name', new.name)
    );
  elsif tg_op = 'UPDATE' and new.status = 'rejected' then
    perform private.queue_email(
      'standort_abgelehnt', new.account_user_id,
      jsonb_build_object(
        'location_name', new.name,
        'reason', new.status_reason,
        -- war schon freigeschaltet = Sperre statt Ablehnung
        'was_approved', old.status = 'approved'
      )
    );
  end if;
  return null;
end;
$$;
create trigger email_on_location_insert after insert on public.locations
  for each row execute function private.email_on_location();
create trigger email_on_location_status after update on public.locations
  for each row when (old.status is distinct from new.status) execute function private.email_on_location();

-- Angebot vom Admin entfernt → Partner
create function private.email_on_offer_removed()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.queue_email(
    'angebot_entfernt', l.account_user_id,
    jsonb_build_object('offer_title', new.title, 'location_name', l.name, 'reason', new.status_reason)
  )
  from public.locations l
  where l.id = new.location_id;
  return null;
end;
$$;
create trigger email_on_offer_removed after update on public.offers
  for each row when (old.status is distinct from new.status and new.status = 'entfernt')
  execute function private.email_on_offer_removed();

-- Angebot abgesagt oder entfernt → Gäste mit aktivem Code. Den Grund bekommen
-- sie nur, wenn ihn der Standort selbst geschrieben hat.
create function private.email_on_voucher_cancelled()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.queue_email(
    'angebot_abgesagt', new.user_id,
    jsonb_build_object(
      'offer_title', o.title,
      'offer_type', o.type,
      'starts_at', o.starts_at,
      'ends_at', o.ends_at,
      'location_name', l.name,
      'reason', case when o.status = 'abgesagt' and o.status_changed_by = l.account_user_id then o.status_reason end,
      'paid', exists (select 1 from public.paid_bookings b where b.voucher_id = new.id)
    )
  )
  from public.offers o
  join public.locations l on l.id = o.location_id
  where o.id = new.offer_id and o.ends_at > now();
  return null;
end;
$$;
create trigger email_on_voucher_cancelled after update on public.vouchers
  for each row when (
    old.status = 'aktiv' and new.status = 'storniert'
    and new.cancel_reason in ('angebot_abgesagt', 'angebot_entfernt')
    and new.user_id is not null
  )
  execute function private.email_on_voucher_cancelled();

-- Bewertung gemeldet → Admins, aber nur bei der ersten offenen Meldung.
-- Meldung bearbeitet → meldende Person.
create function private.email_on_review_report()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_location_name text;
  v_hidden boolean;
begin
  select l.name, r.hidden_at is not null into v_location_name, v_hidden
  from public.reviews r
  join public.locations l on l.id = r.location_id
  where r.id = new.review_id;

  if tg_op = 'INSERT' then
    if not exists (
      select 1 from public.review_reports rr
      where rr.review_id = new.review_id and rr.resolved_at is null and rr.id <> new.id
    ) then
      perform private.queue_email_to_admins(
        'bewertung_gemeldet', jsonb_build_object('location_name', v_location_name, 'report_reason', new.reason)
      );
    end if;
  else
    perform private.queue_email(
      'meldung_bearbeitet', new.reporter_id,
      jsonb_build_object('location_name', v_location_name, 'hidden', v_hidden)
    );
  end if;
  return null;
end;
$$;
create trigger email_on_review_report_insert after insert on public.review_reports
  for each row execute function private.email_on_review_report();
create trigger email_on_review_report_resolved after update on public.review_reports
  for each row when (old.resolved_at is null and new.resolved_at is not null)
  execute function private.email_on_review_report();

-- Bewertung ausgeblendet → Autor
create function private.email_on_review_hidden()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.queue_email(
    'bewertung_ausgeblendet', new.user_id,
    jsonb_build_object(
      'location_name', (select l.name from public.locations l where l.id = new.location_id),
      'reason', new.hidden_reason,
      'reported', exists (select 1 from public.review_reports rr where rr.review_id = new.id)
    )
  );
  return null;
end;
$$;
create trigger email_on_review_hidden after update on public.reviews
  for each row when (old.hidden_at is null and new.hidden_at is not null)
  execute function private.email_on_review_hidden();

-- Konto gesperrt (Admin oder No-Shows) → Person
create function private.email_on_block()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.admin_blocked_until > now()
    and (old.admin_blocked_until, old.admin_block_reason)
      is distinct from (new.admin_blocked_until, new.admin_block_reason)
  then
    perform private.queue_email(
      'konto_gesperrt', new.id,
      jsonb_build_object('cause', 'admin', 'until', new.blocked_until, 'reason', new.admin_block_reason)
    );
  elsif new.blocked_until > now() and (old.blocked_until is null or new.blocked_until > old.blocked_until) then
    perform private.queue_email(
      'konto_gesperrt', new.id,
      jsonb_build_object('cause', 'no_show', 'until', new.blocked_until, 'no_shows', new.block_no_shows)
    );
  end if;
  return null;
end;
$$;
create trigger email_on_block after update on public.profiles
  for each row when (
    old.blocked_until is distinct from new.blocked_until
    or old.admin_blocked_until is distinct from new.admin_blocked_until
    or old.admin_block_reason is distinct from new.admin_block_reason
  )
  execute function private.email_on_block();

-- ----------------------------------------------------------------------------
-- 4. Worker (nur service_role)
--
-- Bis zu 8 Versuche mit Abständen von 2 Minuten bis gut 11 Stunden, zusammen
-- etwa 26 Stunden. Ein aufgebrauchtes Tageslimit beim Versanddienst übersteht das.
-- ----------------------------------------------------------------------------
create function public.claim_email_batch(p_limit integer default 20)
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
        when o.status = 'processing' and o.attempts >= 8 then 'ABGEBROCHEN'
        when not exists (
          select 1 from auth.users u
          where u.id = o.recipient_user_id and u.email <> '' and u.email_confirmed_at is not null
        ) then 'KEINE_ADRESSE'
        else 'ZU_SPAET'
      end
  where o.status in ('pending', 'processing')
    and o.next_attempt_at <= now()
    and (
      (o.status = 'processing' and o.attempts >= 8)
      or o.created_at <= now() - interval '3 days'
      or (o.kind = 'angebot_abgesagt' and (o.payload ->> 'ends_at')::timestamptz <= now())
      or not exists (
        select 1 from auth.users u
        where u.id = o.recipient_user_id and u.email <> '' and u.email_confirmed_at is not null
      )
    );

  return query
  with picked as (
    select o.id
    from public.email_outbox o
    where o.status in ('pending', 'processing') and o.next_attempt_at <= now()
    order by o.next_attempt_at, o.id
    limit greatest(1, least(coalesce(p_limit, 20), 100))
    for update skip locked
  ),
  claimed as (
    update public.email_outbox o
    set status = 'processing', attempts = o.attempts + 1, next_attempt_at = now() + interval '10 minutes'
    from picked
    where o.id = picked.id
    returning o.id, o.kind, o.recipient_user_id, o.payload, o.attempts
  )
  select
    c.id, c.kind, u.email::text,
    case when u.raw_user_meta_data ->> 'locale' = 'en' then 'en' else 'de' end,
    p.first_name, c.payload, c.attempts
  from claimed c
  join auth.users u on u.id = c.recipient_user_id
  left join public.profiles p on p.id = c.recipient_user_id
  order by c.id;
end;
$$;
comment on function public.claim_email_batch(integer) is
  'Worker (send-email): holt bis zu p_limit fällige E-Mails mit Adresse und Sprache. Nur service_role.';

create function public.finish_email_batch(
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
    set status = case when f.retry and o.attempts < 8 then 'pending' else 'failed' end::public.notification_status,
        last_error = f.error,
        next_attempt_at = now() + make_interval(mins => 2 * o.attempts * o.attempts * o.attempts)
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
  'Worker (send-email): markiert E-Mails als verschickt oder fehlgeschlagen (mit wachsendem Abstand). Nur service_role.';

-- Nutzt dieselben Vault-Secrets wie der Push-Versand
create function private.invoke_email_worker()
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_url text;
  v_key text;
begin
  if not exists (
    select 1 from public.email_outbox o
    where o.status in ('pending', 'processing') and o.next_attempt_at <= now()
  ) then
    return null;
  end if;

  select s.decrypted_secret into v_url from vault.decrypted_secrets s where s.name = 'project_url';
  select s.decrypted_secret into v_key from vault.decrypted_secrets s where s.name = 'push_worker_key';
  if v_url is null or v_key is null then
    raise warning 'send-email: Vault-Secrets project_url und push_worker_key fehlen';
    return null;
  end if;

  return net.http_post(
    url := rtrim(v_url, '/') || '/functions/v1/send-email',
    headers := jsonb_build_object('Content-Type', 'application/json', 'apikey', v_key),
    body := '{}'::jsonb,
    timeout_milliseconds := 30000
  );
end;
$$;
comment on function private.invoke_email_worker() is
  'pg_cron: ruft die Edge Function send-email auf, wenn fällige E-Mails warten.';

select cron.schedule('unfair-send-email', '* * * * *', 'select private.invoke_email_worker()');

-- ----------------------------------------------------------------------------
-- 5. Admin: Schalter, Stand, Probe-Mail
-- ----------------------------------------------------------------------------
create function public.set_emails_enabled(p_enabled boolean)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_admin uuid := private.require_admin();
begin
  if p_enabled is null then
    perform private.raise_error('UNGUELTIGE_EINGABE', 'Bitte angeben, ob E-Mails verschickt werden sollen.');
  end if;
  update public.settings s set emails_enabled = p_enabled, updated_by = v_admin where s.id;
  return p_enabled;
end;
$$;
comment on function public.set_emails_enabled is
  'Nur Admin: Versand von E-Mails ein- oder ausschalten. Schon vorgemerkte gehen auch nach dem Ausschalten noch raus.';

create function public.send_test_email()
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_admin uuid := private.require_admin();
  v_id bigint;
begin
  insert into public.email_outbox (kind, recipient_user_id) values ('test', v_admin) returning id into v_id;
  return v_id;
end;
$$;
comment on function public.send_test_email is
  'Nur Admin: Probe-Mail an die eigene Adresse, auch bei ausgeschaltetem Versand. Geht mit dem nächsten Lauf raus (höchstens eine Minute).';

create function public.get_email_status()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_result jsonb;
begin
  perform private.require_admin();

  select jsonb_build_object(
    'enabled', (select s.emails_enabled from public.settings s where s.id),
    'waiting', count(*) filter (where o.status in ('pending', 'processing')),
    'overdue', count(*) filter (
      where o.status in ('pending', 'processing') and o.next_attempt_at < now() - interval '15 minutes'
    ),
    'last_sent_at', max(o.sent_at),
    'sent_7d', count(*) filter (where o.sent_at > now() - interval '7 days'),
    -- auch Einträge, die noch einmal versucht werden: So steht der Fehler gleich da
    'errors_7d', coalesce((
      select jsonb_agg(jsonb_build_object('error', f.error, 'count', f.n) order by f.n desc, f.error)
      from (
        select left(e.last_error, 80) as error, count(*)::integer as n
        from public.email_outbox e
        where e.last_error is not null and e.created_at > now() - interval '7 days'
        group by 1
      ) f
    ), '[]'::jsonb)
  ) into v_result
  from public.email_outbox o;
  return v_result;
end;
$$;
comment on function public.get_email_status is
  'Nur Admin: Schalter, Warteschlange, zuletzt verschickt und Fehler der letzten 7 Tage.';

-- ----------------------------------------------------------------------------
-- 6. Aufräumen: Unverändert, nur mit den E-Mails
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
begin
  delete from cron.job_run_details d where d.end_time < now() - interval '7 days';
  get diagnostics v_cron = row_count;

  -- Erledigte Benachrichtigungen. Doppelte entstehen dadurch nicht: Erinnerungen
  -- gibt es nur vor dem Termin, Absagen und neue Angebote nur im Moment selbst.
  delete from public.notification_outbox o
  where o.status in ('sent', 'failed') and o.created_at < now() - interval '30 days';
  get diagnostics v_outbox = row_count;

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

  return jsonb_build_object(
    'cron_runs', v_cron,
    'notifications', v_outbox,
    'emails', v_emails,
    'views_anonymized', v_views,
    'waitlist_attempts', v_attempts
  );
end;
$$;
comment on function private.run_cleanup() is
  'pg_cron, nachts: löscht Cron-Protokoll älter als 7 Tage, erledigte Benachrichtigungen und E-Mails älter als 30 Tage und Prüfsummen der Warteliste älter als 1 Tag, anonymisiert Angebotsaufrufe älter als 90 Tage.';

-- ----------------------------------------------------------------------------
-- Rechte
-- ----------------------------------------------------------------------------
revoke all on function private.queue_email(public.email_kind, uuid, jsonb) from public, anon, authenticated;
revoke all on function private.queue_email_to_admins(public.email_kind, jsonb) from public, anon, authenticated;
revoke all on function private.keep_admin_block() from public;
revoke all on function private.reviews_check_block() from public;
revoke all on function private.email_on_location() from public;
revoke all on function private.email_on_offer_removed() from public;
revoke all on function private.email_on_voucher_cancelled() from public;
revoke all on function private.email_on_review_report() from public;
revoke all on function private.email_on_review_hidden() from public;
revoke all on function private.email_on_block() from public;
revoke all on function private.invoke_email_worker() from public, anon, authenticated;

revoke all on function public.claim_email_batch(integer) from public, anon, authenticated;
revoke all on function public.finish_email_batch(bigint[], jsonb) from public, anon, authenticated;
grant execute on function public.claim_email_batch(integer) to service_role;
grant execute on function public.finish_email_batch(bigint[], jsonb) to service_role;

revoke all on function public.block_user(uuid, text, integer) from public;
revoke all on function public.set_emails_enabled(boolean) from public;
revoke all on function public.send_test_email() from public;
revoke all on function public.get_email_status() from public;
grant execute on function public.block_user(uuid, text, integer) to authenticated;
grant execute on function public.set_emails_enabled(boolean) to authenticated;
grant execute on function public.send_test_email() to authenticated;
grant execute on function public.get_email_status() to authenticated;
