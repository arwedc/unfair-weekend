-- ============================================================================
-- Push, Teil 4: seltener, gebündelt und nur mit Einwilligung
--
-- Bisher löste jedes neue Angebot sofort eine Nachricht aus, auch nachts und
-- auch für die andere Stadt. Die einzige Erinnerung kam zwei Stunden vorher,
-- also nach der Stornofrist.
--
-- 1. Städte, um Angebote der Stadt eines Geräts zuzuordnen
-- 2. push_tokens: Sprache, Stadt und was dieses Gerät bekommen möchte
-- 3. Neue Angebote: von Lieblingsorten tagsüber, zu Interessen einmal am Tag
-- 4. Am Abend vorher: Erinnerung an den Termin oder an den ablaufenden Code
-- 5. claim_push_batch: nur passende Geräte, nichts Überholtes
--
-- Ersetzt werden register_push_token (alter Aufruf geht weiter), der Trigger
-- für neue Angebote und claim_push_batch (liefert zusätzlich die Sprache).
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Städte
--
-- Dieselben wie in der App (apps/mobile/src/features/offers/cities.ts), ein
-- Test in tooling/db vergleicht beide. Auch die Zuordnung ist gleich: Ein
-- Angebot gehört zur nächstgelegenen Stadt.
-- ----------------------------------------------------------------------------
create table private.cities (
  id text primary key,
  name text not null,
  lat double precision not null,
  lng double precision not null
);
comment on table private.cities is 'Städte, in denen es Angebote gibt. Kommt eine dazu, hier und in der App ergänzen.';
alter table private.cities enable row level security;

insert into private.cities (id, name, lat, lng) values
  ('muenster', 'Münster', 51.9607, 7.6261),
  ('koeln', 'Köln', 50.9384, 6.9599);

create function private.nearest_city(p_lat double precision, p_lng double precision)
returns text
language sql
stable
set search_path = ''
as $$
  select c.id
  from private.cities c
  where p_lat is not null and p_lng is not null
  -- Auf so kurzen Strecken genügt die Ebene
  order by power(c.lat - p_lat, 2) + power((c.lng - p_lng) * cos(radians(p_lat)), 2)
  limit 1;
$$;
comment on function private.nearest_city(double precision, double precision) is
  'Kennung der nächstgelegenen Stadt aus private.cities.';

-- ----------------------------------------------------------------------------
-- 2. Geräte
--
-- Über neue Angebote zu schreiben ist Werbung. Dafür braucht es eine eigene
-- Einwilligung (UWG § 7, Apple 4.5.4), deshalb steht hier ihr Zeitpunkt. Sie
-- gilt nur für die Person, die sie gegeben hat.
-- ----------------------------------------------------------------------------
alter table public.push_tokens
  add column locale text not null default 'de' check (locale in ('de', 'en')),
  add column city text references private.cities (id) on delete set null,
  add column bookings boolean not null default true,
  add column offers_consent_at timestamptz;

comment on column public.push_tokens.locale is 'Sprache der App auf diesem Gerät.';
comment on column public.push_tokens.city is 'In der App gewählte Stadt. Neue Angebote zu Interessen kommen nur von dort.';
comment on column public.push_tokens.bookings is 'Möchte Nachrichten zu eigenen Buchungen: Erinnerungen, Absagen, ablaufende Codes.';
comment on column public.push_tokens.offers_consent_at is
  'Seit wann dieses Gerät Nachrichten über neue Angebote erlaubt. null = nicht erlaubt. Der Wortlaut steht in der Git-Historie der App.';

create index push_tokens_city_idx on public.push_tokens (city);

drop function public.register_push_token(text, public.push_platform);

create function public.register_push_token(
  p_token text,
  p_platform public.push_platform,
  p_locale text default null,
  p_city text default null,
  p_bookings boolean default null,
  p_offers boolean default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := private.require_user();
  -- Kennt die Datenbank die Stadt (noch) nicht, bleibt sie leer
  v_city text := (select c.id from private.cities c where c.id = p_city);
begin
  if p_token is null or char_length(p_token) not between 1 and 500 or p_platform is null
    or p_locale not in ('de', 'en')
  then
    perform private.raise_error('UNGUELTIGE_EINGABE', 'Ungültiger Push-Token.');
  end if;

  insert into public.push_tokens as t (user_id, token, platform, locale, city, bookings, offers_consent_at)
  values (
    v_uid, p_token, p_platform, coalesce(p_locale, 'de'), v_city, coalesce(p_bookings, true),
    case when p_offers then now() end
  )
  on conflict (token) do update
    set user_id = excluded.user_id,
        platform = excluded.platform,
        last_seen_at = now(),
        -- Ohne Angabe bleibt der Wert. Meldet sich ein anderes Konto auf dem Gerät an, beginnt es neu.
        locale = case when t.user_id = excluded.user_id then coalesce(p_locale, t.locale) else excluded.locale end,
        city = case when t.user_id = excluded.user_id and p_city is null then t.city else excluded.city end,
        bookings = case
          when t.user_id = excluded.user_id then coalesce(p_bookings, t.bookings)
          else excluded.bookings
        end,
        offers_consent_at = case
          when t.user_id <> excluded.user_id then excluded.offers_consent_at
          when p_offers is null then t.offers_consent_at
          when p_offers then coalesce(t.offers_consent_at, now())
        end;
end;
$$;

comment on function public.register_push_token is
  'Gerät für Push anmelden, mit Sprache, gewählter Stadt und den beiden Schaltern: p_bookings (eigene Buchungen, Standard an) und p_offers (neue Angebote, nur mit Einwilligung). null lässt einen Wert, wie er ist. Ein Token gehört immer dem zuletzt angemeldeten Konto.';

-- Will dieses Gerät diese Art von Nachricht?
create function private.push_devices(p_user_id uuid, p_type public.notification_type)
returns setof public.push_tokens
language sql
stable
set search_path = ''
as $$
  select t.*
  from public.push_tokens t
  where t.user_id = p_user_id
    and case
      when p_type::text in ('neues_angebot', 'neue_angebote') then t.offers_consent_at is not null
      else t.bookings
    end;
$$;
comment on function private.push_devices(uuid, public.notification_type) is
  'Geräte einer Person, die diese Art von Nachricht bekommen möchten.';

-- ----------------------------------------------------------------------------
-- 3. Neue Angebote
--
-- Der Trigger merkt das Angebot nur vor. Verschickt wird alle fünf Minuten,
-- aber nur von 9 bis 21 Uhr:
--   - Lieblingsort: eine Nachricht je Ort. Wer mehrere Termine hintereinander
--     anlegt, soll nicht für jeden einzeln klingeln. Deshalb erst, wenn zehn
--     Minuten nichts dazukam, spätestens nach einer Stunde.
--   - Interessen: alles seit gestern in einer Nachricht um 17 Uhr, nur aus der
--     Stadt des Geräts. Was schon vom Lieblingsort kam, fehlt darin.
-- Was abgesagt, ausgebucht oder vorbei ist, kommt nicht mehr vor.
-- ----------------------------------------------------------------------------
create table private.offer_news (
  offer_id uuid primary key references public.offers (id) on delete cascade,
  created_at timestamptz not null default now(),
  -- Wann es für Lieblingsorte bzw. Interessen verarbeitet wurde
  fans_at timestamptz,
  digest_at timestamptz
);
comment on table private.offer_news is
  'Neue Angebote, über die noch nicht geschrieben wurde. Ist beides erledigt, verschwindet die Zeile (private.announce_new_offers).';
alter table private.offer_news enable row level security;

create or replace function private.enqueue_new_offer_notifications()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.status = 'aktiv' then
    insert into private.offer_news (offer_id) values (new.id) on conflict do nothing;
  end if;
  return null;
end;
$$;
comment on function private.enqueue_new_offer_notifications() is
  'Trigger: merkt ein neues Angebot vor. Die Nachrichten macht private.announce_new_offers().';

create function private.announce_new_offers(p_now timestamptz default now())
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_local timestamp := p_now at time zone 'Europe/Berlin';
  v_today timestamptz := date_trunc('day', v_local) at time zone 'Europe/Berlin';
  v_digest timestamptz := (v_local::date + time '17:00') at time zone 'Europe/Berlin';
  v_fans integer;
  v_digests integer := 0;
begin
  if v_local::time < time '09:00' or v_local::time >= time '21:00' then
    return 0;
  end if;

  -- Lieblingsorte
  with due as (
    select o.location_id
    from private.offer_news n
    join public.offers o on o.id = n.offer_id
    where n.fans_at is null
    group by o.location_id
    having max(n.created_at) <= p_now - interval '10 minutes'
      or min(n.created_at) <= p_now - interval '1 hour'
  ),
  handled as (
    update private.offer_news n
    set fans_at = p_now
    from public.offers o
    where o.id = n.offer_id
      and n.fans_at is null
      and o.location_id in (select d.location_id from due d)
    returning n.offer_id, n.created_at
  ),
  news as (
    select o.*, l.name as location_name,
      -- gleiche Rechnung wie list_offers (abgerundet)
      ((o.original_price_cents - o.deal_price_cents) * 100 / o.original_price_cents)::integer as discount
    from handled h
    join public.offers o on o.id = h.offer_id
    join public.locations l on l.id = o.location_id
    where h.created_at > p_now - interval '24 hours'
      and l.status = 'approved'
      and o.status = 'aktiv'
      and o.relevant_at > p_now
      and o.seats_taken < o.capacity
  )
  insert into public.notification_outbox (type, recipient_user_id, offer_id, payload, created_at)
  select
    'neues_angebot', f.user_id,
    case when count(*) = 1 then (array_agg(n.id))[1] end,
    jsonb_build_object(
      'count', count(*),
      'location_id', n.location_id,
      'location_name', n.location_name,
      'offers', (array_agg(
        jsonb_build_object('title', n.title, 'discount_percent', n.discount) order by n.relevant_at, n.id
      ))[1:3]
    ),
    p_now
  from news n
  join public.favorite_locations f on f.location_id = n.location_id
  join public.profiles p on p.id = f.user_id
  where (p.blocked_until is null or p.blocked_until <= p_now)
    and exists (select 1 from private.push_devices(f.user_id, 'neues_angebot'))
    and not exists (select 1 from public.vouchers v where v.offer_id = n.id and v.user_id = f.user_id)
  group by f.user_id, n.location_id, n.location_name
  on conflict (recipient_user_id, offer_id) where voucher_id is null do nothing;
  get diagnostics v_fans = row_count;

  -- Interessen
  if p_now >= v_digest then
    with handled as (
      update private.offer_news n
      set digest_at = p_now
      where n.digest_at is null and n.created_at <= v_digest
      returning n.offer_id, n.created_at
    ),
    news as (
      select o.*, l.name as location_name, c.id as city, c.name as city_name,
        ((o.original_price_cents - o.deal_price_cents) * 100 / o.original_price_cents)::integer as discount
      from handled h
      join public.offers o on o.id = h.offer_id
      join public.locations l on l.id = o.location_id
      join private.cities c on c.id = private.nearest_city(o.lat, o.lng)
      where h.created_at > p_now - interval '48 hours'
        and l.status = 'approved'
        and o.status = 'aktiv'
        and o.relevant_at > p_now
        and o.seats_taken < o.capacity
    )
    insert into public.notification_outbox (type, recipient_user_id, offer_id, payload, created_at)
    select
      'neue_angebote', f.user_id,
      case when count(*) = 1 then (array_agg(n.id))[1] end,
      jsonb_build_object(
        'count', count(*),
        'city_name', case when count(distinct n.city) = 1 then min(n.city_name) end,
        'offers', (array_agg(
          jsonb_build_object(
            'title', n.title, 'discount_percent', n.discount, 'location_name', n.location_name
          ) order by n.discount desc, n.relevant_at, n.id
        ))[1:3]
      ),
      p_now
    from news n
    join public.favorite_categories f on f.category = n.category
    join public.profiles p on p.id = f.user_id
    where (p.blocked_until is null or p.blocked_until <= p_now)
      and exists (
        select 1 from private.push_devices(f.user_id, 'neue_angebote') t where t.city = n.city
      )
      and not exists (
        select 1 from public.favorite_locations fl
        where fl.user_id = f.user_id and fl.location_id = n.location_id
      )
      and not exists (select 1 from public.vouchers v where v.offer_id = n.id and v.user_id = f.user_id)
      -- Höchstens eine am Tag, auch wenn ein Angebot genau um 17 Uhr dazukommt
      and not exists (
        select 1 from public.notification_outbox o
        where o.recipient_user_id = f.user_id and o.type = 'neue_angebote' and o.created_at >= v_today
      )
    group by f.user_id
    on conflict (recipient_user_id, offer_id) where voucher_id is null do nothing;
    get diagnostics v_digests = row_count;
  end if;

  delete from private.offer_news n where n.fans_at is not null and n.digest_at is not null;
  return v_fans + v_digests;
end;
$$;
comment on function private.announce_new_offers(timestamptz) is
  'pg_cron: Nachrichten über neue Angebote, 9 bis 21 Uhr. Lieblingsorte gebündelt je Ort, Interessen einmal am Tag um 17 Uhr aus der eigenen Stadt. Nur an Geräte mit Einwilligung.';

-- ----------------------------------------------------------------------------
-- 4. Am Abend vorher (18 bis 21 Uhr)
--
-- Einzeltermin: „Morgen um 19 Uhr“, mit der Uhrzeit, bis zu der man noch
-- stornieren kann. Zeitraum: morgen ist der letzte Tag. Wer erst heute gebucht
-- hat, weiß es noch. Stellt der Admin die kurze Erinnerung auf zwölf Stunden
-- oder mehr, entfällt die für Einzeltermine, sonst kämen zwei kurz nacheinander.
-- ----------------------------------------------------------------------------
create function private.enqueue_evening_reminders(p_now timestamptz default now())
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_local timestamp := p_now at time zone 'Europe/Berlin';
  v_today timestamptz := v_local::date::timestamp at time zone 'Europe/Berlin';
  v_tomorrow timestamptz := (v_local::date + 1)::timestamp at time zone 'Europe/Berlin';
  v_day_after timestamptz := (v_local::date + 2)::timestamp at time zone 'Europe/Berlin';
  v_settings public.settings := private.get_settings();
  v_count integer;
begin
  if v_local::time < time '18:00' or v_local::time >= time '21:00' then
    return 0;
  end if;

  insert into public.notification_outbox (type, recipient_user_id, offer_id, voucher_id, payload)
  select
    (case o.type when 'einzeltermin' then 'erinnerung_vortag' else 'code_laeuft_ab' end)::public.notification_type,
    v.user_id, o.id, v.id,
    jsonb_build_object(
      'offer_title', o.title,
      'starts_at', o.starts_at,
      'ends_at', o.ends_at,
      'location_name', l.name,
      'short_code', v.short_code,
      'cancel_until', case o.type
        when 'einzeltermin' then o.starts_at - make_interval(hours => v_settings.cancel_deadline_hours)
      end
    )
  from public.vouchers v
  join public.offers o on o.id = v.offer_id
  join public.locations l on l.id = o.location_id
  where v.status = 'aktiv'
    and v.claimed_at < v_today
    and o.status = 'aktiv'
    -- relevant_at ist der Beginn eines Einzeltermins bzw. das Ende eines Zeitraums
    and case o.type
      when 'einzeltermin' then
        o.relevant_at >= v_tomorrow and o.relevant_at < v_day_after and v_settings.reminder_hours_before < 12
      -- Ein Ende um Mitternacht zählt zum Tag davor
      else o.relevant_at > v_tomorrow and o.relevant_at <= v_day_after
    end
    and exists (select 1 from private.push_devices(v.user_id, 'erinnerung'))
  on conflict (type, voucher_id) do nothing;
  get diagnostics v_count = row_count;
  return v_count;
end;
$$;
comment on function private.enqueue_evening_reminders(timestamptz) is
  'pg_cron, 18 bis 21 Uhr: Erinnerung an den Termin morgen (mit Stornofrist) und an Codes, deren letzter Tag morgen ist. Einmal pro Code.';

-- ----------------------------------------------------------------------------
-- 5. claim_push_batch
--
-- Sortiert vorher aus, was nicht mehr sinnvoll ist:
--   - fünfmal abgeholt, nie zurückgemeldet                → failed, ABGEBROCHEN
--   - kein Gerät, das diese Art haben möchte              → failed, KEIN_GERAET
--   - Termin hat begonnen bzw. ist vorbei                 → failed, ZU_SPAET
--   - Erinnerung für morgen, die erst heute rausginge     → failed, ZU_SPAET
--   - neue Angebote, älter als 24 Stunden                 → failed, ZU_SPAET
--   - Code nicht mehr aktiv, Angebot nicht mehr buchbar   → failed, UEBERHOLT
-- Abgeholte Einträge stehen auf 'processing' und werden nach 10 Minuten wieder
-- fällig, falls der Worker abstürzt, bevor er finish_push_batch aufruft.
-- ----------------------------------------------------------------------------
drop function public.claim_push_batch(integer);

create function public.claim_push_batch(p_limit integer default 100)
returns table (
  outbox_id bigint,
  notification_type public.notification_type,
  recipient_id uuid,
  offer_id uuid,
  voucher_id uuid,
  payload jsonb,
  attempts integer,
  tokens text[],
  locales text[]
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_today date := (now() at time zone 'Europe/Berlin')::date;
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
    and not exists (select 1 from private.push_devices(o.recipient_user_id, o.type));

  update public.notification_outbox o
  set status = 'failed', last_error = 'ZU_SPAET'
  where o.status in ('pending', 'processing')
    and o.next_attempt_at <= now()
    and (
      (o.type = 'erinnerung' and (o.payload ->> 'starts_at')::timestamptz <= now())
      or (
        o.type = 'erinnerung_vortag'
        and ((o.payload ->> 'starts_at')::timestamptz at time zone 'Europe/Berlin')::date <= v_today
      )
      or (o.type in ('angebot_abgesagt', 'code_laeuft_ab') and (o.payload ->> 'ends_at')::timestamptz <= now())
      or (o.voucher_id is null and o.created_at <= now() - interval '24 hours')
    );

  update public.notification_outbox o
  set status = 'failed', last_error = 'UEBERHOLT'
  where o.status in ('pending', 'processing')
    and o.next_attempt_at <= now()
    and case
      when o.type in ('erinnerung', 'erinnerung_vortag', 'code_laeuft_ab') then not exists (
        select 1 from public.vouchers v where v.id = o.voucher_id and v.status = 'aktiv'
      )
      when o.voucher_id is null and o.offer_id is not null then not exists (
        select 1 from public.offers f
        where f.id = o.offer_id and f.status = 'aktiv' and f.relevant_at > now() and f.seats_taken < f.capacity
      )
      else false
    end;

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
    c.id, c.type, c.recipient_user_id, c.offer_id, c.voucher_id, c.payload, c.attempts, d.tokens, d.locales
  from claimed c
  cross join lateral (
    select
      coalesce(array_agg(t.token order by t.id), '{}') as tokens,
      coalesce(array_agg(t.locale order by t.id), '{}') as locales
    from private.push_devices(c.recipient_user_id, c.type) t
  ) d
  order by c.id;
end;
$$;

comment on function public.claim_push_batch(integer) is
  'Worker (send-push): holt bis zu p_limit fällige Outbox-Einträge mit den Geräten, die sie bekommen sollen (tokens und locales gehören paarweise zusammen). Nur service_role.';

-- ----------------------------------------------------------------------------
-- Cron und Rechte
-- ----------------------------------------------------------------------------
select cron.schedule('unfair-announce-offers', '*/5 * * * *', 'select private.announce_new_offers()');
select cron.schedule('unfair-evening-reminders', '*/5 * * * *', 'select private.enqueue_evening_reminders()');

revoke all on table private.cities, private.offer_news from public, anon, authenticated;
revoke all on function private.nearest_city(double precision, double precision) from public, anon, authenticated;
revoke all on function private.push_devices(uuid, public.notification_type) from public, anon, authenticated;
revoke all on function private.announce_new_offers(timestamptz) from public, anon, authenticated;
revoke all on function private.enqueue_evening_reminders(timestamptz) from public, anon, authenticated;

revoke all on function public.register_push_token(text, public.push_platform, text, text, boolean, boolean) from public, anon;
grant execute on function public.register_push_token(text, public.push_platform, text, text, boolean, boolean) to authenticated;

revoke all on function public.claim_push_batch(integer) from public, anon, authenticated;
grant execute on function public.claim_push_batch(integer) to service_role;
