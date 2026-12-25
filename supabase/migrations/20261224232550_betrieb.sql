-- ============================================================================
-- Betrieb: was Standorte und Admin im Alltag brauchen
--
-- 1. No-Show zurücknehmen (Standort) und Nutzer entsperren (Admin)
-- 2. Nutzer suchen (Admin, für Rückfragen)
-- 3. Bewertungen melden (alle Konten) und Meldungen bearbeiten (Admin)
-- 4. Code-Limits über update_settings einstellbar
-- 5. Push: Absagen nicht mehr verschicken, wenn der Termin schon vorbei ist
-- 6. Aufräum-Job (Cron-Protokoll, alte Benachrichtigungen, alte Aufrufe)
-- 7. Betriebsstatus für den Admin (läuft der Versand, laufen die Jobs?)
--
-- Neue Tabellen, Spalten und Funktionen. Ersetzt werden (gleiches Verhalten,
-- nur ergänzt): mark_no_show, set_review_hidden, list_location_reviews,
-- claim_push_batch und update_settings.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. No-Show zurücknehmen, Nutzer entsperren
--
-- Beim Sperren springt no_show_count auf 0. Um einen No-Show später richtig
-- herauszurechnen, muss bekannt sein, ob er noch im Zähler steckt oder schon in
-- der Sperre. Dafür die zwei Spalten.
-- ----------------------------------------------------------------------------
alter table public.profiles
  add column no_show_reset_at timestamptz,
  add column block_no_shows integer not null default 0 check (block_no_shows >= 0);

comment on column public.profiles.no_show_reset_at is
  'Wann no_show_count zuletzt auf 0 gesetzt wurde (Sperre oder Entsperren durch den Admin). Ältere No-Shows stecken nicht mehr im Zähler.';
comment on column public.profiles.block_no_shows is
  'So viele No-Shows haben zur laufenden Sperre geführt (0 = keine Sperre).';

-- Schon bestehende Sperren: Beginn und Anzahl aus den Einstellungen ableiten
update public.profiles p
set no_show_reset_at = p.blocked_until - make_interval(days => s.block_days),
    block_no_shows = s.no_show_limit
from public.settings s
where s.id and p.blocked_until is not null;

-- Unverändert bis auf die zwei neuen Spalten beim Sperren
create or replace function public.mark_no_show(p_voucher_id uuid)
returns table (
  id uuid,
  status public.voucher_status,
  no_show_at timestamptz,
  user_blocked boolean,
  blocked_until timestamptz
)
language plpgsql
security definer
set search_path = ''
as $$
#variable_conflict use_column
declare
  v_location public.locations := private.require_location(true);
  v_settings public.settings := private.get_settings();
  v_voucher public.vouchers;
  v_offer public.offers;
  v_profile public.profiles;
  v_blocked boolean := false;
begin
  select * into v_voucher from public.vouchers v where v.id = p_voucher_id;
  if found then
    select * into v_offer from public.offers o where o.id = v_voucher.offer_id;
  end if;
  if v_voucher.id is null or v_offer.location_id <> v_location.id then
    perform private.raise_error('CODE_NICHT_GEFUNDEN', 'Diesen Code gibt es nicht.');
  end if;
  if v_offer.type <> 'einzeltermin' then
    perform private.raise_error('NO_SHOW_NUR_EINZELTERMIN', 'No-Shows gibt es nur bei Einzelterminen.');
  end if;

  select * into v_voucher from public.vouchers v where v.id = p_voucher_id for update;
  if v_voucher.status <> 'aktiv' then
    perform private.raise_error('CODE_NICHT_AKTIV', 'Dieser Code ist nicht mehr aktiv.');
  end if;
  if now() < v_offer.starts_at then
    perform private.raise_error('NO_SHOW_ZU_FRUEH', 'No-Show erst ab Beginn des Termins.');
  end if;
  if now() > v_offer.ends_at + interval '48 hours' then
    perform private.raise_error('NO_SHOW_ZU_SPAET', 'No-Show nur bis 48 Std. nach Ende möglich.');
  end if;

  update public.vouchers v
  set status = 'no_show', no_show_at = now(), no_show_by = v_location.account_user_id
  where v.id = p_voucher_id
  returning * into v_voucher;

  perform private.log_event('no_show', v_offer, v_voucher.user_id, v_voucher.id, v_voucher.seats);

  if v_voucher.user_id is not null then
    select * into v_profile from public.profiles p where p.id = v_voucher.user_id for update;
    if v_profile.no_show_count + 1 >= v_settings.no_show_limit then
      update public.profiles p
      set no_show_count = 0,
          no_show_reset_at = now(),
          blocked_until = now() + make_interval(days => v_settings.block_days),
          -- Läuft schon eine Sperre, zählen deren No-Shows weiter mit
          block_no_shows = p.no_show_count + 1
            + case when p.blocked_until > now() then p.block_no_shows else 0 end
      where p.id = v_profile.id
      returning * into v_profile;
      v_blocked := true;
    else
      update public.profiles p set no_show_count = p.no_show_count + 1
      where p.id = v_profile.id
      returning * into v_profile;
    end if;
  end if;

  return query select v_voucher.id, v_voucher.status, v_voucher.no_show_at, v_blocked,
    case when v_blocked then v_profile.blocked_until end;
end;
$$;

create function public.undo_no_show(p_voucher_id uuid)
returns table (
  id uuid,
  status public.voucher_status,
  user_unblocked boolean
)
language plpgsql
security definer
set search_path = ''
as $$
#variable_conflict use_column
declare
  v_location public.locations := private.require_location(true);
  v_settings public.settings := private.get_settings();
  v_voucher public.vouchers;
  v_offer public.offers;
  v_profile public.profiles;
  v_no_show_at timestamptz;
  v_missing integer;
  v_unblocked boolean := false;
begin
  -- Sperrreihenfolge wie überall: Angebot, Code, Profil. Die Sperre auf dem
  -- Angebot hält eine gleichzeitige Absage auf.
  select o.* into v_offer
  from public.offers o
  where o.location_id = v_location.id
    and o.id = (select v.offer_id from public.vouchers v where v.id = p_voucher_id)
  for no key update;
  if not found then
    perform private.raise_error('CODE_NICHT_GEFUNDEN', 'Diesen Code gibt es nicht.');
  end if;

  select * into v_voucher from public.vouchers v where v.id = p_voucher_id for update;
  if v_voucher.status <> 'no_show' then
    perform private.raise_error('STATUS_UNGUELTIG', 'Dieser Code ist nicht als „nicht erschienen“ markiert.');
  end if;
  -- Bei bezahlten Buchungen hängen Auszahlung und Status an Stripe
  if exists (select 1 from public.paid_bookings b where b.voucher_id = p_voucher_id) then
    perform private.raise_error('STATUS_UNGUELTIG', 'Bei bezahlten Buchungen lässt sich das nicht zurücknehmen.');
  end if;
  if now() > v_offer.ends_at + interval '48 hours' then
    perform private.raise_error('NO_SHOW_ZU_SPAET', 'Zurücknehmen geht nur bis 48 Std. nach Ende.');
  end if;

  v_no_show_at := v_voucher.no_show_at;

  -- Wieder aktiv: Bis zum Ende lässt sich der Code einlösen, 48 Std. danach
  -- läuft er ab, ohne Strafe. Wurde das Angebot inzwischen abgesagt, gibt es
  -- nichts mehr einzulösen, dann läuft er sofort ab.
  update public.vouchers v
  set status = case when v_offer.status = 'aktiv' then 'aktiv' else 'abgelaufen' end::public.voucher_status,
      expired_at = case when v_offer.status = 'aktiv' then null else now() end,
      no_show_at = null,
      no_show_by = null
  where v.id = p_voucher_id
  returning * into v_voucher;

  -- Der No-Show war ein Irrtum und zählt auch in den Kennzahlen nicht
  delete from public.events e where e.voucher_id = p_voucher_id and e.type = 'no_show';

  if v_voucher.user_id is not null then
    select * into v_profile from public.profiles p where p.id = v_voucher.user_id for update;

    if v_profile.no_show_reset_at is null or v_no_show_at > v_profile.no_show_reset_at then
      -- steckt noch im Zähler
      update public.profiles p set no_show_count = greatest(p.no_show_count - 1, 0)
      where p.id = v_profile.id;
    elsif v_profile.blocked_until > now() then
      -- steckt in der laufenden Sperre: Reichen die übrigen No-Shows noch dafür?
      v_missing := greatest(v_settings.no_show_limit - (v_profile.block_no_shows - 1), 0);
      if v_missing <= v_profile.no_show_count then
        -- ja, notfalls rücken spätere No-Shows aus dem Zähler nach
        update public.profiles p
        set block_no_shows = p.block_no_shows - 1 + v_missing,
            no_show_count = p.no_show_count - v_missing
        where p.id = v_profile.id;
      else
        update public.profiles p
        set blocked_until = null,
            block_no_shows = 0,
            no_show_count = p.block_no_shows - 1 + p.no_show_count,
            no_show_reset_at = null
        where p.id = v_profile.id;
        v_unblocked := true;
      end if;
    end if;
    -- sonst gehört er zu einer abgelaufenen Sperre, da ist nichts mehr zu ändern
  end if;

  return query select v_voucher.id, v_voucher.status, v_unblocked;
end;
$$;

comment on function public.undo_no_show is
  'Standort: „nicht erschienen“ zurücknehmen, bis 48 Std. nach Ende. Der Code ist wieder aktiv, der No-Show zählt nicht mehr. Eine dadurch ausgelöste Sperre wird aufgehoben, wenn die übrigen No-Shows nicht reichen.';

create function public.unblock_user(p_user_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.require_admin();

  update public.profiles p
  set blocked_until = null, block_no_shows = 0, no_show_count = 0, no_show_reset_at = now()
  where p.id = p_user_id;
  if not found then
    perform private.raise_error('KEIN_PROFIL', 'Dieses Konto gibt es nicht.');
  end if;
end;
$$;

comment on function public.unblock_user is
  'Nur Admin: hebt eine Sperre auf und setzt den No-Show-Zähler auf 0. Auch ohne Sperre möglich.';

-- ----------------------------------------------------------------------------
-- 2. Nutzer suchen
--
-- Die E-Mail steht nur in auth.users. Sie wird hier gelesen, aber nirgends
-- zusätzlich gespeichert (wie bei get_pending_location_contacts).
-- ----------------------------------------------------------------------------
create function public.list_users(
  p_search text default null,
  p_only_blocked boolean default false,
  p_limit integer default 50,
  p_offset integer default 0
)
returns table (
  user_id uuid,
  email text,
  first_name text,
  last_name text,
  role public.app_role,
  location_name text,
  created_at timestamptz,
  no_show_count integer,
  blocked_until timestamptz,
  active_vouchers integer,
  redeemed_vouchers integer,
  no_shows integer,
  total_count integer
)
language plpgsql
stable
security definer
set search_path = ''
as $$
#variable_conflict use_column
declare
  v_search text := nullif(lower(btrim(coalesce(p_search, ''))), '');
  v_short_code text := private.normalize_short_code(p_search);
begin
  perform private.require_admin();

  return query
  with page as (
    select
      p.id, u.email::text as email, p.first_name, p.last_name, p.role, l.name as location_name,
      p.created_at, p.no_show_count,
      case when p.blocked_until > now() then p.blocked_until end as blocked_until,
      count(*) over ()::integer as total_count
    from public.profiles p
    join auth.users u on u.id = p.id
    left join public.locations l on l.account_user_id = p.id
    where (not coalesce(p_only_blocked, false) or p.blocked_until > now())
      and (
        v_search is null
        or position(v_search in lower(concat_ws(' ', u.email, p.first_name, p.last_name, l.name))) > 0
        or p.id::text = v_search
        or p.id = (select v.user_id from public.vouchers v where v.short_code = v_short_code)
      )
    order by p.created_at desc, p.id
    limit least(greatest(coalesce(p_limit, 50), 1), 100)
    offset greatest(coalesce(p_offset, 0), 0)
  )
  select
    page.id, page.email, page.first_name, page.last_name, page.role, page.location_name,
    page.created_at, page.no_show_count, page.blocked_until,
    codes.active, codes.redeemed, codes.no_shows,
    page.total_count
  from page
  cross join lateral (
    select
      count(*) filter (where v.status = 'aktiv')::integer as active,
      count(*) filter (where v.status = 'eingeloest')::integer as redeemed,
      count(*) filter (where v.status = 'no_show')::integer as no_shows
    from public.vouchers v
    where v.user_id = page.id
  ) codes
  order by page.created_at desc, page.id;
end;
$$;

comment on function public.list_users is
  'Nur Admin: Konten mit Login-E-Mail, neueste zuerst. Sucht in E-Mail, Name und Standortname, außerdem nach genauer Konto-ID oder Kurzcode. blocked_until ist nur bei laufender Sperre gesetzt. Max. 100 pro Seite, total_count = alle Treffer.';

-- ----------------------------------------------------------------------------
-- 3. Bewertungen melden
--
-- Jedes angemeldete Konto kann eine sichtbare Bewertung melden, auch der
-- betroffene Standort. Für die meldende Person verschwindet sie sofort, für alle
-- anderen erst, wenn der Admin sie ausblendet.
-- ----------------------------------------------------------------------------
create type public.review_report_reason as enum (
  'beleidigung',
  'falsch',
  'spam',
  'persoenliche_daten',
  'sonstiges'
);

create table public.review_reports (
  id bigint generated always as identity primary key,
  review_id uuid not null references public.reviews (id) on delete cascade,
  -- null nach Kontolöschung: Die Meldung bleibt, die Person nicht
  reporter_id uuid references public.profiles (id) on delete set null,
  reason public.review_report_reason not null,
  comment text check (comment is null or char_length(comment) between 1 and 500),
  created_at timestamptz not null default now(),
  resolved_at timestamptz,
  resolved_by uuid references auth.users (id) on delete set null,
  constraint review_reports_one_per_reporter unique (review_id, reporter_id)
);
comment on table public.review_reports is
  'Meldungen zu Bewertungen. Zugriff nur über RPCs (report_review, get_my_review_reports, list_reported_reviews, dismiss_review_reports, set_review_hidden).';
comment on column public.review_reports.resolved_at is
  'Vom Admin bearbeitet (Bewertung ausgeblendet oder Meldung verworfen). null = offen.';

-- review_id ist über den Unique-Index abgedeckt
create index review_reports_open_idx on public.review_reports (review_id) where resolved_at is null;
create index review_reports_reporter_id_idx on public.review_reports (reporter_id);
create index review_reports_resolved_by_idx on public.review_reports (resolved_by);

alter table public.review_reports enable row level security;
revoke all on table public.review_reports from anon, authenticated;

create function public.report_review(
  p_review_id uuid,
  p_reason public.review_report_reason,
  p_comment text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := private.require_user();
  v_comment text := nullif(btrim(coalesce(p_comment, '')), '');
  v_author uuid;
begin
  if p_reason is null then
    perform private.raise_error('UNGUELTIGE_EINGABE', 'Bitte wähle einen Grund.');
  end if;
  if char_length(v_comment) > 500 then
    perform private.raise_error('UNGUELTIGE_EINGABE', 'Der Text darf höchstens 500 Zeichen haben.');
  end if;

  select r.user_id into v_author
  from public.reviews r
  where r.id = p_review_id and r.hidden_at is null;
  if not found then
    perform private.raise_error('BEWERTUNG_NICHT_GEFUNDEN', 'Diese Bewertung gibt es nicht.');
  end if;
  if v_author = v_uid then
    perform private.raise_error('UNGUELTIGE_EINGABE', 'Deine eigene Bewertung kannst du nicht melden.');
  end if;

  -- Zweite Meldung derselben Person: kein Fehler, die erste zählt
  insert into public.review_reports (review_id, reporter_id, reason, comment)
  values (p_review_id, v_uid, p_reason, v_comment)
  on conflict on constraint review_reports_one_per_reporter do nothing;
end;
$$;

comment on function public.report_review is
  'Meldet eine sichtbare Bewertung an den Admin (jedes angemeldete Konto, nicht die eigene). Text optional, max. 500 Zeichen. Mehrfaches Melden ist kein Fehler.';

create function public.list_reported_reviews()
returns table (
  review_id uuid,
  location_id uuid,
  location_name text,
  rating smallint,
  comment text,
  created_at timestamptz,
  author_id uuid,
  author_name text,
  report_count integer,
  first_reported_at timestamptz,
  reports jsonb
)
language plpgsql
stable
security definer
set search_path = ''
as $$
#variable_conflict use_column
begin
  perform private.require_admin();

  return query
  select
    r.id, l.id, l.name, r.rating, r.comment, r.created_at,
    r.user_id, private.review_author_name(p.first_name, p.last_name),
    open_reports.report_count, open_reports.first_reported_at, open_reports.reports
  from (
    select
      rr.review_id,
      count(*)::integer as report_count,
      min(rr.created_at) as first_reported_at,
      jsonb_agg(
        jsonb_build_object(
          'reason', rr.reason,
          'comment', rr.comment,
          'created_at', rr.created_at,
          -- für die Antwort an die meldende Person; null nach Kontolöschung
          'reporter_email', u.email
        )
        order by rr.created_at, rr.id
      ) as reports
    from public.review_reports rr
    left join auth.users u on u.id = rr.reporter_id
    where rr.resolved_at is null
    group by rr.review_id
  ) open_reports
  join public.reviews r on r.id = open_reports.review_id
  join public.locations l on l.id = r.location_id
  join public.profiles p on p.id = r.user_id
  order by open_reports.first_reported_at, r.id
  limit 100;
end;
$$;

comment on function public.list_reported_reviews is
  'Nur Admin: Bewertungen mit offenen Meldungen, die am längsten wartende zuerst (max. 100). reports enthält Grund, Text, Zeitpunkt und die E-Mail der meldenden Person.';

create function public.dismiss_review_reports(p_review_id uuid)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_admin uuid := private.require_admin();
  v_count integer;
begin
  update public.review_reports rr
  set resolved_at = now(), resolved_by = v_admin
  where rr.review_id = p_review_id and rr.resolved_at is null;
  get diagnostics v_count = row_count;
  return v_count;
end;
$$;

comment on function public.dismiss_review_reports is
  'Nur Admin: verwirft alle offenen Meldungen zu einer Bewertung, sie bleibt sichtbar. Gibt die Anzahl zurück. Zum Ausblenden set_review_hidden nehmen, das erledigt die Meldungen mit.';

create function public.get_my_review_reports()
returns table (
  review_id uuid,
  reported_at timestamptz,
  resolved_at timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  select rr.review_id, rr.created_at, rr.resolved_at
  from public.review_reports rr
  where rr.reporter_id = (select auth.uid())
  order by rr.created_at desc, rr.id desc
  limit 200;
$$;

comment on function public.get_my_review_reports is
  'Die eigenen Meldungen zu Bewertungen, neueste zuerst (max. 200). resolved_at gesetzt = der Admin hat sie bearbeitet; ist die Bewertung dann noch sichtbar, wurde die Meldung verworfen.';

-- Unverändert, nur: Ausblenden erledigt offene Meldungen mit
create or replace function public.set_review_hidden(
  p_review_id uuid,
  p_hidden boolean,
  p_reason text default null
)
returns table (
  id uuid,
  hidden_at timestamptz,
  hidden_reason text
)
language plpgsql
security definer
set search_path = ''
as $$
#variable_conflict use_column
declare
  v_admin uuid := private.require_admin();
  v_review public.reviews;
begin
  if p_hidden is null then
    perform private.raise_error('UNGUELTIGE_EINGABE', 'Bitte angeben, ob die Bewertung sichtbar sein soll.');
  end if;

  update public.reviews r
  set hidden_at = case when p_hidden then coalesce(r.hidden_at, now()) end,
      hidden_by = case when p_hidden then v_admin end,
      hidden_reason = case when p_hidden then left(nullif(btrim(coalesce(p_reason, '')), ''), 500) end
  where r.id = p_review_id
  returning * into v_review;

  if not found then
    perform private.raise_error('BEWERTUNG_NICHT_GEFUNDEN', 'Diese Bewertung gibt es nicht.');
  end if;

  if p_hidden then
    update public.review_reports rr
    set resolved_at = now(), resolved_by = v_admin
    where rr.review_id = p_review_id and rr.resolved_at is null;
  end if;

  return query select v_review.id, v_review.hidden_at, v_review.hidden_reason;
end;
$$;

comment on function public.set_review_hidden is
  'Nur Admin: Bewertung ausblenden (p_hidden = true, Grund optional) oder wieder einblenden. Ausblenden erledigt offene Meldungen mit.';

-- Unverändert, nur: Was man selbst gemeldet hat, sieht man nicht mehr
create or replace function public.list_location_reviews(
  p_location_id uuid,
  p_limit integer default 20,
  p_offset integer default 0
)
returns table (
  id uuid,
  rating smallint,
  comment text,
  created_at timestamptz,
  author_name text,
  offer_title text
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    r.id, r.rating, r.comment, r.created_at,
    private.review_author_name(p.first_name, p.last_name),
    o.title
  from public.reviews r
  join public.locations l on l.id = r.location_id
  join public.profiles p on p.id = r.user_id
  join public.vouchers v on v.id = r.voucher_id
  join public.offers o on o.id = v.offer_id
  where r.location_id = p_location_id
    and r.hidden_at is null
    and l.status = 'approved'
    and not exists (
      select 1 from public.review_reports rr
      where rr.review_id = r.id and rr.reporter_id = (select auth.uid())
    )
  order by r.created_at desc, r.id
  limit least(greatest(coalesce(p_limit, 20), 1), 50)
  offset greatest(coalesce(p_offset, 0), 0);
$$;

comment on function public.list_location_reviews is
  'Sichtbare Bewertungen eines freigeschalteten Standorts, neueste zuerst (max. 50 pro Seite). Name als „Vorname I.“. Auch ohne Login. Selbst gemeldete Bewertungen fehlen.';

-- ----------------------------------------------------------------------------
-- 4. update_settings: Code-Limits einstellbar
--
-- Zwei optionale Parameter am Ende (null = Wert bleibt). Bisherige Aufrufe
-- funktionieren unverändert. Die alte Signatur wird entfernt, damit PostgREST
-- keine zwei Kandidaten hat.
-- ----------------------------------------------------------------------------
drop function public.update_settings(integer, integer, integer, integer, integer);

create function public.update_settings(
  p_min_discount_percent integer,
  p_cancel_deadline_hours integer,
  p_no_show_limit integer,
  p_block_days integer,
  p_reminder_hours_before integer,
  p_max_active_vouchers integer default null,
  p_max_claims_per_day integer default null
)
returns public.settings
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_admin uuid := private.require_admin();
  v_settings public.settings;
begin
  if p_min_discount_percent is null or p_min_discount_percent not between 0 and 100
    or p_cancel_deadline_hours is null or p_cancel_deadline_hours not between 0 and 168
    or p_no_show_limit is null or p_no_show_limit not between 1 and 20
    or p_block_days is null or p_block_days not between 1 and 365
    or p_reminder_hours_before is null or p_reminder_hours_before not between 0 and 72
    or p_max_active_vouchers not between 1 and 100
    or p_max_claims_per_day not between 1 and 1000
  then
    perform private.raise_error(
      'UNGUELTIGE_EINGABE',
      'Erlaubt: Mindestrabatt 0–100 %, Storno-Frist 0–168 Std., No-Show-Limit 1–20, Sperre 1–365 Tage, '
        || 'Erinnerung 0–72 Std., aktive Codes 1–100, Codes in 24 Std. 1–1000.'
    );
  end if;

  update public.settings s
  set min_discount_percent = p_min_discount_percent,
      cancel_deadline_hours = p_cancel_deadline_hours,
      no_show_limit = p_no_show_limit,
      block_days = p_block_days,
      reminder_hours_before = p_reminder_hours_before,
      max_active_vouchers = coalesce(p_max_active_vouchers, s.max_active_vouchers),
      max_claims_per_day = coalesce(p_max_claims_per_day, s.max_claims_per_day),
      updated_by = v_admin
  where s.id
  returning * into v_settings;
  return v_settings;
end;
$$;

comment on function public.update_settings is
  'Nur Admin: globale Einstellungen ändern. Die ersten fünf Werte sind Pflicht, die Code-Limits bleiben ohne Angabe unverändert.';

-- ----------------------------------------------------------------------------
-- 5. claim_push_batch: keine Absage für einen Termin, der schon vorbei ist
--
-- Sortiert vorher aus, was nicht mehr sinnvoll ist:
--   - fünfmal abgeholt, nie zurückgemeldet       → failed, ABGEBROCHEN
--   - Empfänger ohne registriertes Gerät        → failed, KEIN_GERAET
--   - Erinnerung, Termin hat schon begonnen      → failed, ZU_SPAET
--   - Absage, Termin ist schon vorbei (neu)      → failed, ZU_SPAET
--   - neues Angebot, älter als 24 Stunden        → failed, ZU_SPAET
-- ----------------------------------------------------------------------------
create or replace function public.claim_push_batch(p_limit integer default 100)
returns table (
  outbox_id bigint,
  notification_type public.notification_type,
  recipient_id uuid,
  offer_id uuid,
  voucher_id uuid,
  payload jsonb,
  attempts integer,
  tokens text[]
)
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.notification_outbox o
  set status = 'failed', last_error = 'ABGEBROCHEN'
  where o.status = 'processing'
    and o.next_attempt_at <= now()
    and o.attempts >= 5;

  update public.notification_outbox o
  set status = 'failed', last_error = 'KEIN_GERAET'
  where o.status in ('pending', 'processing')
    and o.next_attempt_at <= now()
    and not exists (select 1 from public.push_tokens t where t.user_id = o.recipient_user_id);

  update public.notification_outbox o
  set status = 'failed', last_error = 'ZU_SPAET'
  where o.status in ('pending', 'processing')
    and o.next_attempt_at <= now()
    and (
      (o.type = 'erinnerung' and (o.payload ->> 'starts_at')::timestamptz <= now())
      or (o.type = 'angebot_abgesagt' and (o.payload ->> 'ends_at')::timestamptz <= now())
      or (o.voucher_id is null and o.created_at <= now() - interval '24 hours')
    );

  return query
  with picked as (
    select o.id
    from public.notification_outbox o
    where o.status in ('pending', 'processing') and o.next_attempt_at <= now()
    order by o.next_attempt_at, o.id
    limit greatest(1, least(coalesce(p_limit, 100), 500))
    for update skip locked
  ),
  claimed as (
    update public.notification_outbox o
    set status = 'processing',
        attempts = o.attempts + 1,
        next_attempt_at = now() + interval '10 minutes'
    from picked
    where o.id = picked.id
    returning o.id, o.type, o.recipient_user_id, o.offer_id, o.voucher_id, o.payload, o.attempts
  )
  select
    c.id, c.type, c.recipient_user_id, c.offer_id, c.voucher_id, c.payload, c.attempts,
    coalesce(
      (select array_agg(t.token order by t.id) from public.push_tokens t where t.user_id = c.recipient_user_id),
      '{}'::text[]
    )
  from claimed c
  order by c.id;
end;
$$;

-- ----------------------------------------------------------------------------
-- 6. Aufräumen, jede Nacht
--
-- pg_cron räumt sein Protokoll nicht selbst auf, bei Jobs im Minutentakt kommen
-- rund 5.000 Zeilen am Tag dazu.
-- ----------------------------------------------------------------------------
create function private.run_cleanup()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_cron integer;
  v_outbox integer;
  v_views integer;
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

  return jsonb_build_object('cron_runs', v_cron, 'notifications', v_outbox, 'views_anonymized', v_views);
end;
$$;

comment on function private.run_cleanup() is
  'pg_cron, nachts: löscht Cron-Protokoll älter als 7 Tage und erledigte Benachrichtigungen älter als 30 Tage, anonymisiert Angebotsaufrufe älter als 90 Tage.';

-- 02:30 UTC, also nachts in Berlin
select cron.schedule('unfair-cleanup', '30 2 * * *', 'select private.run_cleanup()');

-- ----------------------------------------------------------------------------
-- 7. Betriebsstatus
--
-- Der Cron-Job für den Push-Versand meldet „succeeded“, sobald er die Edge
-- Function angestoßen hat, auch wenn sie gar nicht antwortet. Verlässlich ist
-- nur die Warteschlange: Bleibt etwas liegen, läuft der Versand nicht.
-- ----------------------------------------------------------------------------
create function public.get_operating_status()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_secrets_ready boolean;
  v_push jsonb;
  v_push_failed jsonb;
  v_http_errors jsonb;
  v_jobs jsonb;
begin
  perform private.require_admin();

  select count(*) = 2 into v_secrets_ready
  from vault.secrets s
  where s.name in ('project_url', 'push_worker_key');

  select jsonb_build_object(
    'waiting', count(*) filter (where o.status in ('pending', 'processing')),
    'overdue', count(*) filter (
      where o.status in ('pending', 'processing') and o.next_attempt_at < now() - interval '15 minutes'
    ),
    'oldest_due_at', min(o.next_attempt_at) filter (where o.status in ('pending', 'processing')),
    'last_sent_at', max(o.sent_at),
    'sent_7d', count(*) filter (where o.status = 'sent' and o.created_at > now() - interval '7 days')
  ) into v_push
  from public.notification_outbox o;

  select coalesce(jsonb_agg(jsonb_build_object('error', f.error, 'count', f.n) order by f.n desc, f.error), '[]'::jsonb)
    into v_push_failed
  from (
    select left(coalesce(o.last_error, 'UNBEKANNT'), 80) as error, count(*)::integer as n
    from public.notification_outbox o
    where o.status = 'failed' and o.created_at > now() - interval '7 days'
    group by 1
  ) f;

  -- Antworten auf Aufrufe aus der Datenbank (pg_net hebt sie einige Stunden auf)
  select coalesce(
      jsonb_agg(
        jsonb_build_object('status_code', h.status_code, 'error', h.error, 'count', h.n, 'last_at', h.last_at)
        order by h.last_at desc
      ),
      '[]'::jsonb
    ) into v_http_errors
  from (
    select r.status_code, left(r.error_msg, 200) as error, count(*)::integer as n, max(r.created) as last_at
    from net._http_response r
    where r.created > now() - interval '1 hour' and (r.status_code is null or r.status_code >= 400)
    group by 1, 2
    order by max(r.created) desc
    limit 5
  ) h;

  with runs as (
    select
      d.jobid,
      max(d.runid) as last_runid,
      max(d.runid) filter (where d.status = 'failed') as last_failed_runid,
      max(d.start_time) as last_run_at,
      count(*) filter (where d.status = 'failed' and d.start_time > now() - interval '24 hours')::integer as failed_24h
    from cron.job_run_details d
    group by d.jobid
  )
  select coalesce(
      jsonb_agg(
        jsonb_build_object(
          'name', j.jobname,
          'schedule', j.schedule,
          'last_run_at', r.last_run_at,
          'failed_24h', coalesce(r.failed_24h, 0),
          'last_error', left(failed_run.return_message, 200),
          -- in Ordnung = eingeschaltet, zuletzt nicht gescheitert, nicht überfällig;
          -- null = noch nie gelaufen (z. B. ein neuer Job)
          'ok', case
            when not j.active then false
            when r.last_run_at is null then null
            else last_run.status <> 'failed'
              and r.last_run_at >= now() - case
                when j.schedule like '% * * * *' then interval '15 minutes' else interval '26 hours'
              end
          end
        )
        order by j.jobname, j.jobid
      ),
      '[]'::jsonb
    ) into v_jobs
  from cron.job j
  left join runs r on r.jobid = j.jobid
  left join cron.job_run_details last_run on last_run.runid = r.last_runid
  left join cron.job_run_details failed_run on failed_run.runid = r.last_failed_runid;

  return jsonb_build_object(
    'as_of', now(),
    'push', v_push || jsonb_build_object(
      'ok', v_secrets_ready and (v_push ->> 'overdue')::integer = 0,
      'secrets_ready', v_secrets_ready,
      'failed_7d', v_push_failed,
      'http_errors_1h', v_http_errors
    ),
    'jobs', v_jobs,
    'pending_locations', (select count(*) from public.locations l where l.status = 'pending'),
    'reported_reviews', (
      select count(distinct rr.review_id) from public.review_reports rr where rr.resolved_at is null
    )
  );
end;
$$;

comment on function public.get_operating_status is
  'Nur Admin: Zustand des Betriebs. push (Warteschlange, Fehler, Vault-Secrets), jobs (Cron mit letztem Lauf), offene Anträge und gemeldete Bewertungen.';

-- ----------------------------------------------------------------------------
-- Rechte
-- ----------------------------------------------------------------------------
revoke all on function public.undo_no_show(uuid) from public;
revoke all on function public.unblock_user(uuid) from public;
revoke all on function public.list_users(text, boolean, integer, integer) from public;
revoke all on function public.report_review(uuid, public.review_report_reason, text) from public;
revoke all on function public.get_my_review_reports() from public;
revoke all on function public.list_reported_reviews() from public;
revoke all on function public.dismiss_review_reports(uuid) from public;
revoke all on function public.update_settings(integer, integer, integer, integer, integer, integer, integer) from public;
revoke all on function public.get_operating_status() from public;
revoke all on function private.run_cleanup() from public, anon, authenticated;

grant execute on function public.undo_no_show(uuid) to authenticated;
grant execute on function public.unblock_user(uuid) to authenticated;
grant execute on function public.list_users(text, boolean, integer, integer) to authenticated;
grant execute on function public.report_review(uuid, public.review_report_reason, text) to authenticated;
grant execute on function public.get_my_review_reports() to authenticated;
grant execute on function public.list_reported_reviews() to authenticated;
grant execute on function public.dismiss_review_reports(uuid) to authenticated;
grant execute on function public.update_settings(integer, integer, integer, integer, integer, integer, integer) to authenticated;
grant execute on function public.get_operating_status() to authenticated;
