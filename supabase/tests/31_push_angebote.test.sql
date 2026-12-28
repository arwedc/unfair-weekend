-- Push: Geräte mit Sprache, Stadt und Einwilligung; neue Angebote tagsüber und gebündelt
select no_plan();

-- ---------------------------------------------------------------------------
-- Städte
-- ---------------------------------------------------------------------------
select is(private.nearest_city(51.9625, 7.628), 'muenster', 'Prinzipalmarkt gehört zu Münster');
select is(private.nearest_city(50.94, 6.95), 'koeln', 'Domplatte gehört zu Köln');
select is(private.nearest_city(null, 7.6), null, 'Ohne Koordinaten keine Stadt');

-- ---------------------------------------------------------------------------
-- register_push_token
-- ---------------------------------------------------------------------------
select tests.set_id('mia', tests.create_nutzer('Mia'));
select tests.set_id('jonas', tests.create_nutzer('Jonas'));

create temp view geraet as
select t.*, (select i.k from tests.ids i where i.v = t.user_id) as who
from public.push_tokens t where t.token = 'ExponentPushToken[test-geraet]';
grant select on geraet to authenticated;

select tests.authenticate_as(tests.id('mia'));
select public.register_push_token('ExponentPushToken[test-geraet]', 'ios');
select tests.clear_authentication();
select ok(
  (select locale = 'de' and city is null and bookings and offers_consent_at is null from geraet),
  'Alter Aufruf ohne Angaben: Buchungen an, neue Angebote ohne Einwilligung aus'
);

select tests.authenticate_as(tests.id('mia'));
select public.register_push_token('ExponentPushToken[test-geraet]', 'ios', 'en', 'koeln', true, true);
select tests.clear_authentication();
select ok(
  (select locale = 'en' and city = 'koeln' and bookings and offers_consent_at is not null from geraet),
  'Sprache, Stadt und Einwilligung werden gespeichert'
);

update public.push_tokens set offers_consent_at = '2026-12-01 10:00+01' where token = 'ExponentPushToken[test-geraet]';
select tests.authenticate_as(tests.id('mia'));
select public.register_push_token('ExponentPushToken[test-geraet]', 'ios', p_offers => true);
select tests.clear_authentication();
select ok(
  (select offers_consent_at = '2026-12-01 10:00+01' and locale = 'en' and city = 'koeln' from geraet),
  'Erneut anmelden: Zeitpunkt der Einwilligung und nicht genannte Werte bleiben'
);

select tests.authenticate_as(tests.id('mia'));
select public.register_push_token('ExponentPushToken[test-geraet]', 'ios', p_city => 'vilnius', p_bookings => false, p_offers => false);
select tests.clear_authentication();
select ok(
  (select city is null and not bookings and offers_consent_at is null from geraet),
  'Beide Schalter aus, unbekannte Stadt bleibt leer'
);

select tests.authenticate_as(tests.id('mia'));
select public.register_push_token('ExponentPushToken[test-geraet]', 'ios', 'en', 'koeln', false, true);
select tests.authenticate_as(tests.id('jonas'));
select public.register_push_token('ExponentPushToken[test-geraet]', 'ios');
select tests.clear_authentication();
select ok(
  (select who = 'jonas' and bookings and offers_consent_at is null and locale = 'de' and city is null from geraet),
  'Anderes Konto auf dem Gerät: Einwilligung und Einstellungen gehen nicht mit über'
);

select tests.authenticate_as(tests.id('mia'));
select is(
  tests.error_code($sql$select public.register_push_token('ExponentPushToken[x]', 'ios', 'fr')$sql$),
  'UNGUELTIGE_EINGABE', 'Unbekannte Sprache wird abgelehnt'
);
select tests.clear_authentication();
select ok(
  not has_function_privilege('anon', 'public.register_push_token(text, public.push_platform, text, text, boolean, boolean)', 'execute'),
  'Ohne Login kein Gerät anmelden'
);
delete from public.push_tokens where token = 'ExponentPushToken[test-geraet]';

-- ---------------------------------------------------------------------------
-- Aufbau für neue Angebote. „Heute“ ist ein fester Tag, damit die Tests zu
-- jeder Uhrzeit gleich laufen.
--   ort:     Lieblingsort, will Angebote
--   nein:    Lieblingsort, hat Angebote nicht erlaubt
--   gesperrt: Lieblingsort, will Angebote, Konto gesperrt
--   kat:     Interesse Kreatives, Münster
--   koeln:   Interesse Kreatives, Köln
--   beide:   Lieblingsort und Interesse, Münster
-- ---------------------------------------------------------------------------
create function pg_temp.um(p_time time, p_days integer default 0)
returns timestamptz language sql stable as $$
  select ((now() at time zone 'Europe/Berlin')::date + 10 + p_days + p_time) at time zone 'Europe/Berlin';
$$;

select tests.set_id('loc', tests.create_location('approved'));
select tests.set_id('loc_b', tests.create_location('approved'));
select tests.set_id('loc_wartet', tests.create_location('pending'));
select tests.set_id(k, tests.create_nutzer('TEST ' || k))
from unnest(array['ort', 'nein', 'gesperrt', 'kat', 'koeln', 'beide']) k;

insert into public.favorite_locations (user_id, location_id)
select tests.id(k), tests.id('loc') from unnest(array['ort', 'nein', 'gesperrt', 'beide']) k;
insert into public.favorite_locations (user_id, location_id) values (tests.id('ort'), tests.id('loc_wartet'));
insert into public.favorite_categories (user_id, category)
select tests.id(k), 'kreativ_workshops' from unnest(array['kat', 'koeln', 'beide']) k;
insert into public.push_tokens (user_id, token, platform, city, offers_consent_at)
select tests.id(k), 'ExponentPushToken[test-' || k || ']', 'ios',
  case k when 'koeln' then 'koeln' else 'muenster' end,
  case when k <> 'nein' then now() end
from unnest(array['ort', 'nein', 'gesperrt', 'kat', 'koeln', 'beide']) k;
update public.profiles set admin_blocked_until = pg_temp.um('00:00', 30) where id = tests.id('gesperrt');

-- Angebot, das zu einer bestimmten Zeit angelegt wurde
create function pg_temp.neu(
  p_key text, p_location text, p_created timestamptz, p_deal integer default 2400, p_lat double precision default 51.9625,
  p_lng double precision default 7.628, p_status public.offer_status default 'aktiv'
)
returns void language plpgsql as $$
declare
  v_id uuid;
begin
  insert into public.offers (
    location_id, title, description, category, image_paths, original_price_cents, deal_price_cents, capacity,
    address, lat, lng, type, starts_at, ends_at, status
  ) values (
    tests.id(p_location), 'TEST ' || p_key, 'Ein Workshop für den Push-Test.', 'kreativ_workshops',
    array['test/bild.jpg'], 4000, p_deal, 10, 'Prinzipalmarkt 1, 48143 Münster', p_lat, p_lng,
    'einzeltermin', pg_temp.um('19:00', 5), pg_temp.um('21:00', 5), p_status
  ) returning id into v_id;
  perform tests.set_id(p_key, v_id);
  update private.offer_news set created_at = p_created where offer_id = v_id;
end;
$$;

create temp view post as
select o.*, (select i.k from tests.ids i where i.v = o.recipient_user_id) as who,
  (select i.k from tests.ids i where i.v = o.offer_id) as offer
from public.notification_outbox o
where o.type in ('neues_angebot', 'neue_angebote') and o.payload ? 'count';

-- ---------------------------------------------------------------------------
-- Lieblingsorte
-- ---------------------------------------------------------------------------
select pg_temp.neu('keramik', 'loc', pg_temp.um('08:00'));
select is((select count(*)::int from post), 0, 'Ein neues Angebot löst nicht sofort eine Nachricht aus');

select private.announce_new_offers(pg_temp.um('08:59'));
select private.announce_new_offers(pg_temp.um('21:00'));
select is((select count(*)::int from post), 0, 'Vor 9 und ab 21 Uhr bleibt es still');

select private.announce_new_offers(pg_temp.um('09:00'));
select is(
  (select array_agg(who order by who) from post), array['beide', 'ort'],
  'Um 9 Uhr: nur Fans des Orts, die Angebote erlaubt haben und nicht gesperrt sind'
);
select ok(
  (select bool_and(
    offer = 'keramik' and voucher_id is null and payload ->> 'location_name' = 'TEST AUTOTEST Standort'
    and payload -> 'offers' = '[{"title": "TEST keramik", "discount_percent": 40}]'::jsonb
  ) from post),
  'Ein Angebot: Nachricht führt direkt dorthin, mit Titel und Rabatt (4000 → 2400 = 40 %)'
);
select private.announce_new_offers(pg_temp.um('09:05'));
select is((select count(*)::int from post), 2, 'Nichts doppelt');
delete from public.notification_outbox where id in (select id from post);

-- Mehrere hintereinander
select pg_temp.neu('serie1', 'loc', pg_temp.um('10:00'));
select pg_temp.neu('serie2', 'loc', pg_temp.um('10:06'));
select private.announce_new_offers(pg_temp.um('10:12'));
select is((select count(*)::int from post), 0, 'Solange der Ort noch anlegt, wird gewartet');
select pg_temp.neu('serie3', 'loc', pg_temp.um('10:12'));
select private.announce_new_offers(pg_temp.um('10:22'));
select ok(
  (select count(*) = 1 and bool_and(offer_id is null and payload ->> 'count' = '3'
     and jsonb_array_length(payload -> 'offers') = 3 and (payload ->> 'location_id')::uuid = tests.id('loc'))
   from post where who = 'ort'),
  'Drei Angebote eines Orts: eine Nachricht, die zum Ort führt'
);
delete from public.notification_outbox where id in (select id from post);

select pg_temp.neu('dauer1', 'loc', pg_temp.um('11:00'));
select pg_temp.neu('dauer2', 'loc', pg_temp.um('11:58'));
select private.announce_new_offers(pg_temp.um('12:00'));
select is((select payload ->> 'count' from post where who = 'ort'), '2', 'Nach einer Stunde wird nicht länger gewartet');
delete from public.notification_outbox where id in (select id from post);

-- Was niemand mehr buchen kann
select pg_temp.neu('weg_abgesagt', 'loc', pg_temp.um('12:00'));
select pg_temp.neu('weg_voll', 'loc', pg_temp.um('12:00'));
select pg_temp.neu('weg_wartet', 'loc_wartet', pg_temp.um('12:00'));
select pg_temp.neu('weg_alt', 'loc', pg_temp.um('12:00', -2));
select pg_temp.neu('weg_nie', 'loc', pg_temp.um('12:00'), p_status => 'abgesagt');
update public.offers set status = 'abgesagt' where id = tests.id('weg_abgesagt');
update public.offers set seats_taken = capacity where id = tests.id('weg_voll');
select private.announce_new_offers(pg_temp.um('12:30'));
select is((select count(*)::int from post), 0, 'Abgesagt, ausgebucht, Ort nicht frei oder zu alt: keine Nachricht');

-- Schon gebucht
select pg_temp.neu('gebucht', 'loc', pg_temp.um('13:00'));
select tests.create_voucher(tests.id('gebucht'), tests.id('ort'));
select private.announce_new_offers(pg_temp.um('13:10'));
select is((select array_agg(who) from post), array['beide'], 'Wer schon gebucht hat, bekommt keine Nachricht');
delete from public.notification_outbox where id in (select id from post);

-- ---------------------------------------------------------------------------
-- Interessen: einmal am Tag um 17 Uhr
-- ---------------------------------------------------------------------------
delete from private.offer_news;
select pg_temp.neu('abends', 'loc_b', pg_temp.um('18:00', -1), 3000);
select pg_temp.neu('morgens', 'loc_b', pg_temp.um('09:00'), 2000);
select pg_temp.neu('vom_ort', 'loc', pg_temp.um('09:00'), 1000);
select pg_temp.neu('in_koeln', 'loc_b', pg_temp.um('09:00'), 2800, 50.94, 6.95);
select pg_temp.neu('zu_spaet', 'loc_b', pg_temp.um('17:03'));

select private.announce_new_offers(pg_temp.um('16:55'));
select is((select count(*)::int from post where type = 'neue_angebote'), 0, 'Vor 17 Uhr keine Sammelnachricht');
select private.announce_new_offers(pg_temp.um('17:05'));

select is(
  (select array_agg(who order by who) from post where type = 'neue_angebote'), array['beide', 'kat', 'koeln'],
  'Sammelnachricht an alle mit passendem Interesse'
);
select is(
  (select payload -> 'offers' from post where type = 'neue_angebote' and who = 'kat'),
  '[{"title": "TEST vom_ort", "discount_percent": 75, "location_name": "TEST AUTOTEST Standort"},
    {"title": "TEST morgens", "discount_percent": 50, "location_name": "TEST AUTOTEST Standort"},
    {"title": "TEST abends", "discount_percent": 25, "location_name": "TEST AUTOTEST Standort"}]'::jsonb,
  'Alles seit gestern 17 Uhr aus der eigenen Stadt, höchster Rabatt zuerst'
);
select ok(
  (select offer_id is null and payload ->> 'city_name' = 'Münster' from post where type = 'neue_angebote' and who = 'kat'),
  'Mehrere Angebote: Nachricht nennt die Stadt'
);
select ok(
  (select offer = 'in_koeln' and payload ->> 'count' = '1' from post where type = 'neue_angebote' and who = 'koeln'),
  'Köln bekommt nur das Angebot aus Köln'
);
select is(
  (select payload ->> 'count' from post where type = 'neue_angebote' and who = 'beide'), '2',
  'Was schon vom Lieblingsort kam, fehlt in der Sammelnachricht'
);

update private.offer_news set created_at = pg_temp.um('16:59') where offer_id = tests.id('zu_spaet');
update public.notification_outbox set created_at = pg_temp.um('17:05') where id in (select id from post);
select private.announce_new_offers(pg_temp.um('17:10'));
select is(
  (select count(*)::int from post where type = 'neue_angebote' and who = 'kat'), 1,
  'Höchstens eine Sammelnachricht am Tag'
);
select private.announce_new_offers(pg_temp.um('20:59', 3));
select is((select count(*)::int from private.offer_news), 0, 'Erledigte Vormerkungen verschwinden');

-- ---------------------------------------------------------------------------
-- Worker: Schalter und überholte Nachrichten
-- ---------------------------------------------------------------------------
delete from public.notification_outbox where id in (select id from post);
update public.notification_outbox set next_attempt_at = now() + interval '1 day' where status in ('pending', 'processing');
select tests.set_id('v_ort', tests.create_voucher(tests.id('keramik'), tests.id('ort')));
select tests.set_id('v_kat', tests.create_voucher(tests.id('keramik'), tests.id('kat'), 1, 'storniert'));
select tests.set_id('v_nein', tests.create_voucher(tests.id('keramik'), tests.id('nein')));
update public.push_tokens set bookings = false where user_id = tests.id('ort');

insert into public.notification_outbox (type, recipient_user_id, offer_id, voucher_id, payload) values
  -- ort: Buchungen aus, Angebote an
  ('angebot_abgesagt', tests.id('ort'), tests.id('keramik'), tests.id('v_ort'), '{}'),
  ('neues_angebot', tests.id('ort'), tests.id('morgens'), null, '{}'),
  -- nein: Buchungen an, Angebote aus
  ('erinnerung', tests.id('nein'), tests.id('keramik'), tests.id('v_nein'), jsonb_build_object('starts_at', now() + interval '1 hour')),
  ('neues_angebot', tests.id('nein'), tests.id('morgens'), null, '{}'),
  -- überholt
  ('erinnerung_vortag', tests.id('kat'), tests.id('keramik'), tests.id('v_kat'), jsonb_build_object('starts_at', now() + interval '1 day')),
  ('neue_angebote', tests.id('kat'), tests.id('weg_voll'), null, '{}'),
  -- zu spät: Termin ist schon heute
  ('erinnerung_vortag', tests.id('nein'), tests.id('keramik'), tests.id('v_nein'), jsonb_build_object('starts_at', now())),
  ('code_laeuft_ab', tests.id('nein'), tests.id('keramik'), tests.id('v_nein'), jsonb_build_object('ends_at', now() - interval '1 minute')),
  -- mehrere Angebote auf einmal haben kein einzelnes, das weg sein könnte
  ('neue_angebote', tests.id('beide'), null, null, '{"count": 2}');

create temp table geholt as select * from public.claim_push_batch(500);
create temp view ergebnis as
select (select i.k from tests.ids i where i.v = o.recipient_user_id) || ' ' || o.type as was, coalesce(o.last_error, 'geholt') as wie
from public.notification_outbox o where o.recipient_user_id in (select v from tests.ids) and o.next_attempt_at <= now() + interval '1 hour';
select is(
  (select jsonb_object_agg(was, wie) from ergebnis),
  '{
    "ort angebot_abgesagt": "KEIN_GERAET", "ort neues_angebot": "geholt",
    "nein erinnerung": "geholt", "nein neues_angebot": "KEIN_GERAET",
    "kat erinnerung_vortag": "UEBERHOLT", "kat neue_angebote": "UEBERHOLT",
    "nein erinnerung_vortag": "ZU_SPAET", "nein code_laeuft_ab": "ZU_SPAET",
    "beide neue_angebote": "geholt"
  }'::jsonb,
  'Jedes Gerät bekommt nur, was es erlaubt hat; Überholtes und Verspätetes entfällt'
);
select is((select count(*)::int from geholt), 3, 'Genau die drei passenden werden abgeholt');

select is(
  (select count(*)::int from cron.job where jobname = 'unfair-announce-offers' and schedule = '*/5 * * * *'), 1,
  'Cron-Job für neue Angebote'
);
select ok(
  not has_function_privilege('authenticated', 'private.announce_new_offers(timestamptz)', 'execute')
  and not has_table_privilege('authenticated', 'private.offer_news', 'select')
  and not has_table_privilege('authenticated', 'private.cities', 'select'),
  'Nutzer kommen an die Helfer nicht heran'
);

select * from finish();
