-- Push: Worker-RPCs (claim/finish), Cron-Job
select no_plan();

-- ---------------------------------------------------------------------------
-- Aufbau
--   fan_ort, fan_kat: Gerät auf Deutsch
--   fan_beide:        Gerät auf Englisch
--   ohne:             kein Gerät
--   fremd:            Gerät, bekommt die Einträge, die niemand mehr braucht
-- ---------------------------------------------------------------------------
select tests.set_id('loc', tests.create_location('approved'));
select tests.set_id('loc_pending', tests.create_location('pending'));
select tests.set_id('fan_ort', tests.create_nutzer('TEST Push Ort'));
select tests.set_id('fan_kat', tests.create_nutzer('TEST Push Kategorie'));
select tests.set_id('fan_beide', tests.create_nutzer('TEST Push Beide'));
select tests.set_id('ohne', tests.create_nutzer('TEST Push Ohne'));
select tests.set_id('fremd', tests.create_nutzer('TEST Push Fremd'));

insert into public.push_tokens (user_id, token, platform, locale, offers_consent_at) values
  (tests.id('fan_ort'), 'ExponentPushToken[test-ort]', 'ios', 'de', now()),
  (tests.id('fan_kat'), 'ExponentPushToken[test-kat]', 'ios', 'de', now()),
  (tests.id('fan_beide'), 'ExponentPushToken[test-beide]', 'android', 'en', now()),
  (tests.id('fremd'), 'ExponentPushToken[test-fremd]', 'ios', 'de', now());

-- Schon vorhandene fällige Einträge beiseiteschieben (nur in dieser Transaktion)
update public.notification_outbox set next_attempt_at = now() + interval '1 day'
where status in ('pending', 'processing');

-- Hilfsabfrage: Outbox-Einträge eines Angebots für einen Testnutzer
create temp view test_outbox as
select o.*, (select i.k from tests.ids i where i.v = o.recipient_user_id) as who
from public.notification_outbox o
where o.recipient_user_id in (
  tests.id('fan_ort'), tests.id('fan_kat'), tests.id('fan_beide'), tests.id('ohne'), tests.id('fremd')
);

-- Angebot direkt anlegen (Kategorie frei wählbar)
create function pg_temp.new_offer(p_location uuid, p_title text, p_status public.offer_status default 'aktiv')
returns uuid language sql as $$
  insert into public.offers (
    location_id, title, description, category, image_paths, original_price_cents,
    deal_price_cents, capacity, address, lat, lng, type, starts_at, ends_at, status
  ) values (
    p_location, p_title, 'Ein Workshop für den Push-Test.', 'kreativ_workshops',
    array['test/bild.jpg'], 4000, 2400, 10, 'Prinzipalmarkt 1, 48143 Münster', 51.9625, 7.628,
    'einzeltermin', now() + interval '3 days', now() + interval '3 days 2 hours', p_status
  ) returning id;
$$;

-- ---------------------------------------------------------------------------
-- Drei Nachrichten „neues Angebot“, wie private.announce_new_offers() sie anlegt
-- (wer wann eine bekommt, prüft 31_push_angebote)
-- ---------------------------------------------------------------------------
select tests.set_id('offer', pg_temp.new_offer(tests.id('loc'), 'TEST Push Keramik'));
select tests.set_id('offer_pending', pg_temp.new_offer(tests.id('loc_pending'), 'TEST Push Wartet'));
select tests.set_id('offer_abgesagt', pg_temp.new_offer(tests.id('loc'), 'TEST Push Abgesagt', 'abgesagt'));

insert into public.notification_outbox (type, recipient_user_id, offer_id)
select 'neues_angebot', tests.id(k), tests.id('offer') from unnest(array['fan_ort', 'fan_kat', 'fan_beide']) k;

select throws_ok(
  format(
    $sql$insert into public.notification_outbox (type, recipient_user_id, offer_id)
         values ('neue_angebote', %L, %L)$sql$,
    tests.id('fan_kat'), tests.id('offer')
  ),
  '23505',
  null,
  'Pro Nutzer und Angebot höchstens eine Nachricht, egal ob vom Ort oder aus den Interessen'
);

-- ---------------------------------------------------------------------------
-- Rechte: Worker-RPCs nur für service_role
-- ---------------------------------------------------------------------------
select ok(not has_function_privilege('anon', 'public.claim_push_batch(integer)', 'execute'),
  'anon darf claim_push_batch nicht');
select ok(not has_function_privilege('authenticated', 'public.claim_push_batch(integer)', 'execute'),
  'Nutzer dürfen claim_push_batch nicht');
select ok(not has_function_privilege('authenticated', 'public.finish_push_batch(bigint[], jsonb, text[])', 'execute'),
  'Nutzer dürfen finish_push_batch nicht');
select ok(has_function_privilege('service_role', 'public.claim_push_batch(integer)', 'execute'),
  'service_role darf claim_push_batch');
select ok(has_function_privilege('service_role', 'public.finish_push_batch(bigint[], jsonb, text[])', 'execute'),
  'service_role darf finish_push_batch');

-- ---------------------------------------------------------------------------
-- claim_push_batch
-- ---------------------------------------------------------------------------
-- Absage an jemanden ohne Gerät
insert into public.notification_outbox (type, recipient_user_id, offer_id, voucher_id, payload)
values ('angebot_abgesagt', tests.id('ohne'), tests.id('offer'),
        tests.create_voucher(tests.id('offer'), tests.id('ohne')), '{}'::jsonb);
-- Erinnerung, deren Termin schon begonnen hat
insert into public.notification_outbox (type, recipient_user_id, offer_id, voucher_id, payload)
values ('erinnerung', tests.id('fan_kat'), tests.id('offer'),
        tests.create_voucher(tests.id('offer'), tests.id('fan_kat')),
        jsonb_build_object('starts_at', now() - interval '5 minutes'));
-- Neues Angebot, das schon über einen Tag wartet
insert into public.notification_outbox (type, recipient_user_id, offer_id, created_at)
values ('neues_angebot', tests.id('fremd'), tests.id('offer_abgesagt'), now() - interval '25 hours');
-- Hängengeblieben: fünfmal abgeholt, nie zurückgemeldet
insert into public.notification_outbox (type, recipient_user_id, offer_id, status, attempts, next_attempt_at)
values ('neues_angebot', tests.id('fremd'), tests.id('offer_pending'), 'processing', 5, now() - interval '1 minute');

create temp table claimed as select * from public.claim_push_batch(500);

select is(
  (select count(*)::int from claimed where recipient_id in (tests.id('fan_ort'), tests.id('fan_kat'), tests.id('fan_beide'))),
  3,
  'Abgeholt: die drei Einträge „neues Angebot“ mit Gerät'
);
select is(
  (select tokens from claimed where recipient_id = tests.id('fan_beide')),
  array['ExponentPushToken[test-beide]'],
  'Abgeholte Einträge bringen die Push-Tokens mit'
);
select is(
  (select array_agg(locales order by tokens) from claimed where recipient_id in (tests.id('fan_beide'), tests.id('fan_ort'))),
  array[array['en'], array['de']],
  'Zu jedem Gerät kommt die Sprache mit'
);
select ok(
  (select bool_and(status = 'processing' and attempts = 1 and next_attempt_at > now())
   from test_outbox where id in (select outbox_id from claimed)),
  'Abgeholt: processing, Versuch 1, vorerst nicht wieder fällig'
);
select is(
  (select last_error from test_outbox where type = 'angebot_abgesagt' and who = 'ohne'),
  'KEIN_GERAET',
  'Ohne Gerät: failed mit KEIN_GERAET'
);
select is(
  (select last_error from test_outbox where type = 'erinnerung' and who = 'fan_kat'),
  'ZU_SPAET',
  'Erinnerung nach Beginn: failed mit ZU_SPAET'
);
select is(
  (select last_error from test_outbox where offer_id = tests.id('offer_abgesagt') and who = 'fremd'),
  'ZU_SPAET',
  'Neues Angebot nach 24 Std.: failed mit ZU_SPAET'
);
select is(
  (select last_error from test_outbox where offer_id = tests.id('offer_pending') and who = 'fremd'),
  'ABGEBROCHEN',
  'Fünfmal abgeholt ohne Rückmeldung: failed mit ABGEBROCHEN'
);
select is(
  (select count(*)::int from public.claim_push_batch(500) c where c.outbox_id in (select outbox_id from claimed)),
  0,
  'Direkt danach wird nichts doppelt abgeholt'
);

-- ---------------------------------------------------------------------------
-- finish_push_batch
-- ---------------------------------------------------------------------------
-- Outbox-IDs sind bigint und passen nicht in tests.ids (uuid), deshalb eine eigene Tabelle
create temp table ids as
select
  (select outbox_id from claimed where recipient_id = tests.id('fan_ort')) as ort,
  (select outbox_id from claimed where recipient_id = tests.id('fan_kat')) as kat,
  (select outbox_id from claimed where recipient_id = tests.id('fan_beide')) as beide;

create temp table result as
select public.finish_push_batch(
  array[(select ort from ids)],
  jsonb_build_array(
    jsonb_build_object('id', (select kat from ids), 'error', 'MessageRateExceeded', 'retry', true),
    jsonb_build_object('id', (select beide from ids), 'error', 'DeviceNotRegistered', 'retry', false)
  ),
  array['ExponentPushToken[test-beide]']
) as r;

select is(
  (select r from result),
  '{"sent": 1, "retry": 1, "failed": 1, "tokens_removed": 1}'::jsonb,
  'Rückmeldung zählt verschickt, erneut, fehlgeschlagen und gelöschte Tokens'
);
select ok(
  (select status = 'sent' and sent_at is not null from public.notification_outbox where id = (select ort from ids)),
  'Verschickt: status sent mit Zeitstempel'
);
select ok(
  (select status = 'pending' and next_attempt_at > now() and last_error = 'MessageRateExceeded'
   from public.notification_outbox where id = (select kat from ids)),
  'Vorübergehender Fehler: wieder pending, später erneut'
);
select ok(
  (select status = 'failed' from public.notification_outbox where id = (select beide from ids)),
  'Dauerhafter Fehler: failed'
);
select is(
  (select count(*)::int from public.push_tokens where token = 'ExponentPushToken[test-beide]'),
  0,
  'Ungültiges Token wird gelöscht'
);

-- Nach fünf Versuchen ist Schluss, auch bei vorübergehenden Fehlern
update public.notification_outbox set status = 'processing', attempts = 5 where id = (select kat from ids);
select public.finish_push_batch('{}', jsonb_build_array(jsonb_build_object('id', (select kat from ids), 'error', 'X')), '{}');
select is(
  (select status::text from public.notification_outbox where id = (select kat from ids)),
  'failed',
  'Ab Versuch 5 endgültig failed'
);

select throws_ok(
  $sql$select public.finish_push_batch('{}', '{"id": 1}'::jsonb, '{}')$sql$,
  'P0001',
  'UNGUELTIGE_EINGABE',
  'p_failed muss eine Liste sein'
);

-- ---------------------------------------------------------------------------
-- Cron und pg_net
-- ---------------------------------------------------------------------------
select ok(exists (select 1 from pg_extension where extname = 'pg_net'), 'pg_net ist installiert');
select is(
  (select count(*)::int from cron.job where jobname = 'unfair-send-push'),
  1,
  'Cron-Job unfair-send-push existiert'
);

update public.notification_outbox set next_attempt_at = now() + interval '1 day'
where status in ('pending', 'processing');
select is(private.invoke_push_worker(), null, 'Nichts fällig: kein Aufruf der Edge Function');

-- Der Blick in die Outbox (jede Minute) kommt über den Teilindex statt über die ganze Tabelle
create function pg_temp.plan_uses(p_sql text, p_index text)
returns boolean
language plpgsql
as $$
declare
  v_line text;
begin
  for v_line in execute 'explain (costs off) ' || p_sql loop
    if position(p_index in v_line) > 0 then
      return true;
    end if;
  end loop;
  return false;
end;
$$;
set local enable_seqscan = off;
select ok(
  pg_temp.plan_uses(
    $sql$select 1 from public.notification_outbox o
         where o.status in ('pending', 'processing') and o.next_attempt_at <= now()$sql$,
    'notification_outbox_due_idx'
  ),
  'Fällige Einträge werden über notification_outbox_due_idx gefunden'
);
set local enable_seqscan = on;

select * from finish();
