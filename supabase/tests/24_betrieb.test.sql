-- Betrieb: No-Show zurücknehmen, entsperren, Nutzer suchen, Limits, Aufräumen, Status
-- (Bewertungen melden: 25_bewertungen_melden.test.sql)
select no_plan();

select tests.set_id('loc', tests.create_location('approved'));
select tests.set_id('loc_user', tests.location_user(tests.id('loc')));
select tests.set_id('fremd_user', tests.location_user(tests.create_location('approved')));
select tests.set_id('admin', tests.create_admin());
select tests.set_id('mia', tests.create_nutzer('Mia'));
select tests.set_id('jonas', tests.create_nutzer('Jonas'));

-- 2 No-Shows → 10 Tage Sperre
update public.settings set no_show_limit = 2, block_days = 10;

-- Code zu einem laufenden Termin; k ist der Name in tests.ids
create function pg_temp.code(p_key text, p_user uuid, p_ends_at timestamptz default now() + interval '1 hour')
returns uuid language sql as $$
  select tests.set_id(p_key, tests.create_voucher(
    tests.set_id('o_' || p_key, tests.create_offer(tests.id('loc'), 'einzeltermin', p_ends_at - interval '2 hours', p_ends_at)),
    p_user
  ));
$$;

-- In einem Test ist now() überall gleich. Damit die Reihenfolge stimmt, werden
-- Code und Zähler nach dem Markieren auf einen früheren Zeitpunkt geschoben.
create function pg_temp.mark_ago(p_key text, p_ago interval)
returns boolean language plpgsql as $$
declare
  v_blocked boolean;
begin
  perform tests.authenticate_as(tests.id('loc_user'));
  select user_blocked into v_blocked from public.mark_no_show(tests.id(p_key));
  perform tests.clear_authentication();
  update public.vouchers set no_show_at = now() - p_ago where id = tests.id(p_key);
  if v_blocked then
    update public.profiles set no_show_reset_at = now() - p_ago
    where id = (select user_id from public.vouchers where id = tests.id(p_key));
  end if;
  return v_blocked;
end;
$$;

create function pg_temp.undo(p_key text)
returns text language plpgsql as $$
declare
  v_row record;
begin
  perform tests.authenticate_as(tests.id('loc_user'));
  select * into v_row from public.undo_no_show(tests.id(p_key));
  perform tests.clear_authentication();
  return v_row.status || case when v_row.user_unblocked then ', entsperrt' else '' end;
end;
$$;

-- „Zähler/No-Shows in der Sperre/gesperrt?“
create function pg_temp.standing(p_key text)
returns text language sql as $$
  select format('%s/%s/%s', no_show_count, block_no_shows, coalesce(blocked_until > now(), false))
  from public.profiles where id = tests.id(p_key);
$$;

-- ---------------------------------------------------------------------------
-- undo_no_show: wer, wann, welcher Code
-- ---------------------------------------------------------------------------
select pg_temp.code('a1', tests.id('mia'));
select pg_temp.code('a_alt', tests.id('jonas'), now() - interval '49 hours');
update public.vouchers set status = 'no_show', no_show_at = now() - interval '50 hours' where id = tests.id('a_alt');

select tests.authenticate_as_anon();
select throws_ok(format('select public.undo_no_show(%L)', tests.id('a1')), '42501', null, 'Ohne Login keine Rechte');
select tests.authenticate_as(tests.id('mia'));
select throws_ok(format('select public.undo_no_show(%L)', tests.id('a1')), 'P0001', 'KEIN_STANDORTKONTO', 'Nutzer können nichts zurücknehmen');
select tests.authenticate_as(tests.id('loc_user'));
select throws_ok(format('select public.undo_no_show(%L)', tests.id('a1')), 'P0001', 'STATUS_UNGUELTIG', 'Code ist noch aktiv');
select throws_ok(format('select public.undo_no_show(%L)', gen_random_uuid()), 'P0001', 'CODE_NICHT_GEFUNDEN', 'unbekannter Code');
select throws_ok(format('select public.undo_no_show(%L)', tests.id('a_alt')), 'P0001', 'NO_SHOW_ZU_SPAET', 'mehr als 48 Std. nach Ende');
select tests.clear_authentication();

select is(pg_temp.mark_ago('a1', '5 minutes'), false, '1. No-Show von Mia');
select is(pg_temp.standing('mia'), '1/0/f', 'Zähler 1, keine Sperre');
select tests.authenticate_as(tests.id('fremd_user'));
select throws_ok(format('select public.undo_no_show(%L)', tests.id('a1')), 'P0001', 'CODE_NICHT_GEFUNDEN', 'fremder Standort');
select tests.clear_authentication();

-- ---------------------------------------------------------------------------
-- undo_no_show ohne Sperre
-- ---------------------------------------------------------------------------
select is(pg_temp.undo('a1'), 'aktiv', 'zurückgenommen: Code ist wieder aktiv');
select is(pg_temp.standing('mia'), '0/0/f', 'Zähler zurück auf 0');
select is(
  (select row(no_show_at, no_show_by, expired_at)::text from public.vouchers where id = tests.id('a1')),
  '(,,)', 'No-Show-Angaben gelöscht'
);
select is(
  (select count(*)::int from public.events where voucher_id = tests.id('a1') and type = 'no_show'),
  0, 'zählt nicht mehr in den Kennzahlen'
);
select is((select seats_taken from public.offers where id = tests.id('o_a1')), 1, 'Platz bleibt belegt');
select tests.authenticate_as(tests.id('loc_user'));
select is(
  (select status::text from public.redeem_voucher((select token from public.vouchers where id = tests.id('a1')))),
  'eingeloest', 'danach normal einlösbar'
);
select tests.clear_authentication();

-- ---------------------------------------------------------------------------
-- undo_no_show mit laufender Sperre
-- ---------------------------------------------------------------------------
select pg_temp.code('b1', tests.id('mia'));
select pg_temp.code('b2', tests.id('mia'));
select is(pg_temp.mark_ago('b1', '60 minutes'), false, 'erster No-Show');
select is(pg_temp.mark_ago('b2', '50 minutes'), true, 'zweiter No-Show sperrt');
select is(pg_temp.standing('mia'), '0/2/t', 'gesperrt, 2 No-Shows stecken in der Sperre');

select is(pg_temp.undo('b1'), 'aktiv, entsperrt', 'einer zu wenig für die Sperre: entsperrt');
select is(pg_temp.standing('mia'), '1/0/f', 'der andere No-Show zählt weiter');
select is(pg_temp.undo('b2'), 'aktiv', 'auch den zweiten zurücknehmen');
select is(pg_temp.standing('mia'), '0/0/f', 'alles zurück auf Anfang');

-- Ein späterer No-Show rückt in die Sperre nach
select pg_temp.code('c1', tests.id('mia'));
select pg_temp.code('c2', tests.id('mia'));
select pg_temp.code('c3', tests.id('mia'));
select pg_temp.mark_ago('c1', '60 minutes');
select pg_temp.mark_ago('c2', '50 minutes');
select is(pg_temp.mark_ago('c3', '40 minutes'), false, 'No-Show während der Sperre: Zähler läuft neu');
select is(pg_temp.standing('mia'), '1/2/t', 'gesperrt, einer danach');
select is(pg_temp.undo('c1'), 'aktiv', 'die übrigen zwei reichen für die Sperre');
select is(pg_temp.standing('mia'), '0/2/t', 'gesperrt, der spätere ist nachgerückt');

-- No-Show nach Beginn der Sperre: nur der Zähler ändert sich
select pg_temp.code('c4', tests.id('mia'));
select pg_temp.mark_ago('c4', '30 minutes');
select is(pg_temp.standing('mia'), '1/2/t', 'wieder einer nach der Sperre');
select is(pg_temp.undo('c4'), 'aktiv', 'diesen zurücknehmen');
select is(pg_temp.standing('mia'), '0/2/t', 'Sperre bleibt, Zähler zurück');

-- Vier No-Shows hintereinander: Einer davon war ein Irrtum, drei reichen weiterhin
select pg_temp.code('d1', tests.id('jonas'));
select pg_temp.code('d2', tests.id('jonas'));
select pg_temp.code('d3', tests.id('jonas'));
select pg_temp.code('d4', tests.id('jonas'));
select pg_temp.mark_ago('d1', '60 minutes');
select pg_temp.mark_ago('d2', '50 minutes');
select pg_temp.mark_ago('d3', '40 minutes');
select is(pg_temp.mark_ago('d4', '30 minutes'), true, 'zweite Sperre während der ersten');
select is(pg_temp.standing('jonas'), '0/4/t', 'alle vier stecken in der Sperre');
select is(pg_temp.undo('d1'), 'aktiv', 'einer zurückgenommen');
select is(pg_temp.standing('jonas'), '0/3/t', 'bleibt gesperrt, drei übrig');

-- Sperre schon abgelaufen: Der Zähler danach bleibt unberührt
update public.profiles set blocked_until = now() - interval '1 minute', no_show_count = 1 where id = tests.id('jonas');
select is(pg_temp.undo('d2'), 'aktiv', 'No-Show aus einer abgelaufenen Sperre');
select is(pg_temp.standing('jonas'), '1/3/f', 'am Zähler ändert sich nichts');

-- ---------------------------------------------------------------------------
-- Sonderfälle: Angebot inzwischen abgesagt, bezahlte Buchung, gelöschtes Konto
-- ---------------------------------------------------------------------------
select tests.set_id('lea', tests.create_nutzer('Lea'));
select pg_temp.code('e1', tests.id('lea'));
select pg_temp.mark_ago('e1', '5 minutes');
update public.offers set status = 'abgesagt' where id = tests.id('o_e1');
select is(pg_temp.undo('e1'), 'abgelaufen', 'abgesagtes Angebot: Code läuft ab statt aktiv zu werden');
select isnt((select expired_at from public.vouchers where id = tests.id('e1')), null, 'expired_at gesetzt');
select is(pg_temp.standing('lea'), '0/0/f', 'der No-Show zählt trotzdem nicht mehr');

select pg_temp.code('e2', tests.id('lea'));
select pg_temp.mark_ago('e2', '5 minutes');
insert into public.paid_bookings (offer_id, location_id, user_id, seats, unit_price_cents, amount_cents, commission_bps, commission_cents, status, reserved_until, voucher_id)
values (tests.id('o_e2'), tests.id('loc'), tests.id('lea'), 1, 2400, 2400, 1500, 360, 'no_show', now(), tests.id('e2'));
select tests.authenticate_as(tests.id('loc_user'));
select throws_ok(format('select public.undo_no_show(%L)', tests.id('e2')), 'P0001', 'STATUS_UNGUELTIG', 'bezahlte Buchung: nicht möglich');
select tests.clear_authentication();

select tests.set_id('tom', tests.create_nutzer('Tom'));
select pg_temp.code('e3', tests.id('tom'));
select pg_temp.mark_ago('e3', '5 minutes');
delete from auth.users where id = tests.id('tom');
select is(pg_temp.undo('e3'), 'aktiv', 'gelöschtes Konto: kein Fehler');

-- ---------------------------------------------------------------------------
-- unblock_user
-- ---------------------------------------------------------------------------
select is(pg_temp.standing('mia'), '0/2/t', 'Mia ist noch gesperrt');
select tests.authenticate_as(tests.id('loc_user'));
select throws_ok(format('select public.unblock_user(%L)', tests.id('mia')), 'P0001', 'KEIN_ZUGRIFF', 'nur Admins entsperren');
select tests.authenticate_as(tests.id('admin'));
select throws_ok(format('select public.unblock_user(%L)', gen_random_uuid()), 'P0001', 'KEIN_PROFIL', 'unbekanntes Konto');
select lives_ok(format('select public.unblock_user(%L)', tests.id('mia')), 'Admin entsperrt');
select tests.clear_authentication();
select is(pg_temp.standing('mia'), '0/0/f', 'Sperre weg, Zähler 0');
select is(pg_temp.undo('c2'), 'aktiv', 'alten No-Show nach dem Entsperren zurücknehmen');
select is(pg_temp.standing('mia'), '0/0/f', 'kein doppelter Abzug');
select tests.authenticate_as(tests.id('mia'));
select is((public.get_my_account() ->> 'is_blocked')::boolean, false, 'die App sieht keine Sperre mehr');

-- ---------------------------------------------------------------------------
-- list_users
-- ---------------------------------------------------------------------------
select throws_ok('select public.list_users()', 'P0001', 'KEIN_ZUGRIFF', 'Nutzer sehen keine Konten');
select tests.clear_authentication();
select tests.set_id('suche', tests.create_user('autotest+Suchmich@example.com', '{"first_name":"Zoë","last_name":"Suchbar"}'));
select pg_temp.code('f1', tests.id('suche'));
update public.profiles set blocked_until = now() + interval '3 days' where id = tests.id('suche');

select tests.authenticate_as(tests.id('admin'));
select is(
  (select row(email, first_name, role, active_vouchers, redeemed_vouchers, no_shows, total_count)::text
   from public.list_users('  SUCHMICH@example ')),
  '(autotest+Suchmich@example.com,Zoë,nutzer,1,0,0,1)',
  'Suche nach E-Mail, Groß- und Kleinschreibung egal'
);
select is((select user_id from public.list_users('zoë suchbar')), tests.id('suche'), 'Suche nach vollem Namen');
select is((select user_id from public.list_users(tests.id('suche')::text)), tests.id('suche'), 'Suche nach Konto-ID');
select is(
  (select user_id from public.list_users((select lower(replace(short_code, '-', ' ')) from public.vouchers where id = tests.id('f1')))),
  tests.id('suche'), 'Suche nach Kurzcode'
);
select is(
  (select location_name from public.list_users(tests.id('loc_user')::text)),
  'TEST AUTOTEST Standort', 'Standortkonto mit Standortname'
);
select is((select count(*)::int from public.list_users('gibt es nicht %')), 0, 'keine Treffer, Platzhalter ohne Wirkung');
select ok(
  (select bool_and(blocked_until > now()) and bool_or(user_id = tests.id('suche')) from public.list_users(null, true, 100)),
  'nur Gesperrte'
);
select is(
  (select blocked_until from public.list_users(tests.id('jonas')::text)),
  null, 'abgelaufene Sperre erscheint nicht als Sperre'
);
select is((select count(*)::int from public.list_users(null, false, 1)), 1, 'seitenweise');
select ok((select total_count > 1 from public.list_users(null, false, 1)), 'total_count zählt alle Treffer');
select isnt(
  (select user_id from public.list_users(null, false, 1, 0)),
  (select user_id from public.list_users(null, false, 1, 1)),
  'zweite Seite'
);

-- ---------------------------------------------------------------------------
-- update_settings: Code-Limits
-- ---------------------------------------------------------------------------
select is(
  (select row(max_active_vouchers, max_claims_per_day)::text from public.update_settings(20, 3, 2, 30, 2, 7, 25)),
  '(7,25)', 'Limits ändern'
);
select is(
  (select row(min_discount_percent, max_active_vouchers, max_claims_per_day)::text from public.update_settings(30, 3, 2, 30, 2)),
  '(30,7,25)', 'ohne Angabe bleiben die Limits'
);
select throws_ok('select public.update_settings(20, 3, 2, 30, 2, 0)', 'P0001', 'UNGUELTIGE_EINGABE', 'mindestens 1 aktiver Code');
select throws_ok('select public.update_settings(20, 3, 2, 30, 2, 5, 1001)', 'P0001', 'UNGUELTIGE_EINGABE', 'höchstens 1000 am Tag');
select tests.clear_authentication();
select is(
  (select count(*)::int from pg_proc p join pg_namespace n on n.oid = p.pronamespace
   where n.nspname = 'public' and p.proname = 'update_settings'),
  1, 'nur eine Fassung, sonst wäre der Aufruf über die API mehrdeutig'
);

-- ---------------------------------------------------------------------------
-- claim_push_batch: Absage für einen Termin, der vorbei ist
-- ---------------------------------------------------------------------------
update public.notification_outbox set next_attempt_at = now() + interval '1 day' where status in ('pending', 'processing');
insert into public.push_tokens (user_id, token, platform) values (tests.id('lea'), 'ExponentPushToken[test-betrieb]', 'ios');
insert into public.notification_outbox (type, recipient_user_id, offer_id, voucher_id, payload)
values
  ('angebot_abgesagt', tests.id('lea'), tests.id('o_a1'), tests.id('a1'), jsonb_build_object('ends_at', now() - interval '1 minute')),
  ('angebot_abgesagt', tests.id('lea'), tests.id('o_b1'), tests.id('b1'), jsonb_build_object('ends_at', now() + interval '1 hour'));
select is(
  (select array_agg(voucher_id) from public.claim_push_batch(500)),
  array[tests.id('b1')], 'nur die Absage, die noch nützt'
);
select is(
  (select status || ' ' || last_error from public.notification_outbox where voucher_id = tests.id('a1')),
  'failed ZU_SPAET', 'die andere wird aussortiert'
);

-- ---------------------------------------------------------------------------
-- run_cleanup
-- ---------------------------------------------------------------------------
select is(
  (select schedule || ' ' || command from cron.job where jobname = 'unfair-cleanup'),
  '30 2 * * * select private.run_cleanup()', 'Aufräum-Job jede Nacht'
);
-- Eigener Job mit eigenem Protokoll, das echte bleibt außen vor
select cron.schedule('test-autotest', '*/5 * * * *', 'select 1');
create function pg_temp.log_run(p_runid integer, p_status text, p_ago interval)
returns void language sql as $$
  insert into cron.job_run_details (jobid, runid, command, status, return_message, start_time, end_time)
  select j.jobid, p_runid, 'select 1', p_status, 'TEST AUTOTEST ' || p_runid, now() - p_ago, now() - p_ago
  from cron.job j where j.jobname = 'test-autotest';
$$;
select pg_temp.log_run(-30, 'succeeded', '8 days');
select pg_temp.log_run(-20, 'failed', '6 days');
select pg_temp.log_run(-10, 'failed', '2 hours');

update public.notification_outbox set status = 'sent', sent_at = now(), created_at = now() - interval '31 days' where voucher_id = tests.id('b1');
insert into public.notification_outbox (type, recipient_user_id, offer_id, voucher_id, created_at, next_attempt_at)
values ('erinnerung', tests.id('lea'), tests.id('o_b2'), tests.id('b2'), now() - interval '31 days', now() - interval '31 days');
insert into public.events (type, offer_id, location_id, category, user_id, created_at)
select 'angebot_angesehen', tests.id('o_a1'), tests.id('loc'), 'kochen_essen', tests.id('lea'), now() - t.ago
from (values (interval '91 days'), (interval '89 days')) t (ago);

select lives_ok('select private.run_cleanup()', 'run_cleanup läuft');
select is(
  (select array_agg(runid order by runid) from cron.job_run_details where runid < 0),
  array[-20, -10]::bigint[], 'Cron-Protokoll: älter als 7 Tage gelöscht'
);
select is(
  (select array_agg(voucher_id) from public.notification_outbox where recipient_user_id = tests.id('lea') and voucher_id in (tests.id('b1'), tests.id('b2'), tests.id('a1'))),
  (select array_agg(v) from (values (tests.id('a1')), (tests.id('b2'))) t (v)),
  'erledigte Benachrichtigungen nach 30 Tagen weg, wartende und neue bleiben'
);
select is(
  (select count(*)::int from public.events where offer_id = tests.id('o_a1') and type = 'angebot_angesehen' and user_id = tests.id('lea')),
  1, 'Aufrufe nach 90 Tagen ohne Person'
);
select is(
  (select count(*)::int from public.events where offer_id = tests.id('o_a1') and type = 'angebot_angesehen'),
  2, 'gezählt werden sie weiter'
);

-- ---------------------------------------------------------------------------
-- get_operating_status
-- ---------------------------------------------------------------------------
select tests.authenticate_as(tests.id('loc_user'));
select throws_ok('select public.get_operating_status()', 'P0001', 'KEIN_ZUGRIFF', 'nur Admins sehen den Status');

-- Der Job ist im Dev-Projekt schon gelaufen, hier zählt der Zustand davor
select tests.clear_authentication();
delete from cron.job_run_details where jobid = (select jobid from cron.job where jobname = 'unfair-cleanup');
select tests.authenticate_as(tests.id('admin'));
create temp table status as select public.get_operating_status() as s;
select is((select (s -> 'push' ->> 'ok')::boolean from status), false, 'überfällige Nachricht: Push nicht in Ordnung');
select is((select (s -> 'push' ->> 'overdue')::int from status), 1, 'eine liegt seit über 15 Minuten');
select ok(
  (select s -> 'push' -> 'failed_7d' @> '[{"error": "ZU_SPAET"}]' from status),
  'Gründe der letzten 7 Tage'
);
select is(
  (select j - 'last_run_at' from status, jsonb_array_elements(s -> 'jobs') j where j ->> 'name' = 'unfair-cleanup'),
  '{"name": "unfair-cleanup", "schedule": "30 2 * * *", "failed_24h": 0, "last_error": null, "ok": null}'::jsonb,
  'neuer Job ohne Lauf: weder gut noch schlecht'
);
select is(
  (select row(j ->> 'ok', j ->> 'failed_24h', j ->> 'last_error')::text from status, jsonb_array_elements(s -> 'jobs') j where j ->> 'name' = 'test-autotest'),
  '(false,1,"TEST AUTOTEST -10")', 'gescheiterter Job'
);
select tests.clear_authentication();

create function pg_temp.job_ok() returns text language plpgsql as $$
declare
  v_ok text;
begin
  perform tests.authenticate_as(tests.id('admin'));
  select j ->> 'ok' into v_ok
  from jsonb_array_elements(public.get_operating_status() -> 'jobs') j where j ->> 'name' = 'test-autotest';
  perform tests.clear_authentication();
  return v_ok;
end;
$$;
select pg_temp.log_run(-5, 'succeeded', '3 minutes');
select is(pg_temp.job_ok(), 'true', 'zuletzt erfolgreich: in Ordnung');
update cron.job_run_details set start_time = now() - interval '16 minutes' where runid = -5;
select is(pg_temp.job_ok(), 'false', 'seit über 15 Minuten kein Lauf');
select cron.alter_job((select jobid from cron.job where jobname = 'test-autotest'), schedule := '0 3 * * *');
select is(pg_temp.job_ok(), 'true', 'bei einem täglichen Job reicht das');
select cron.alter_job((select jobid from cron.job where jobname = 'test-autotest'), active := false);
select is(pg_temp.job_ok(), 'false', 'ausgeschalteter Job');

update public.notification_outbox set status = 'sent' where status in ('pending', 'processing');
select tests.authenticate_as(tests.id('admin'));
select is(
  (public.get_operating_status() -> 'push' ->> 'ok')::boolean,
  (public.get_operating_status() -> 'push' ->> 'secrets_ready')::boolean,
  'nichts überfällig: in Ordnung, sobald die Vault-Secrets da sind'
);

select * from finish();
