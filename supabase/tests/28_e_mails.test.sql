-- E-Mails: wann welche entsteht, Worker, Schalter. Dazu die Sperre durch den Admin.
select no_plan();

update public.settings set emails_enabled = false;
delete from public.email_outbox;
-- Nur der Admin dieses Tests soll zählen
update public.profiles set role = 'nutzer' where role = 'admin';

select tests.set_id('admin', tests.create_admin());
select tests.set_id('loc', tests.create_location('approved'));
select tests.set_id('loc_user', tests.location_user(tests.id('loc')));
select tests.set_id('mia', tests.create_nutzer('Mia'));
select tests.set_id('jonas', tests.create_nutzer('Jonas'));
select tests.set_id('lea', tests.create_nutzer('Lea'));

create function pg_temp.mails(p_kind text) returns integer language sql as $$
  select count(*)::int from public.email_outbox where kind::text = p_kind;
$$;
create function pg_temp.last_payload(p_kind text) returns jsonb language sql as $$
  select payload from public.email_outbox where kind::text = p_kind order by id desc limit 1;
$$;

-- ---------------------------------------------------------------------------
-- Rechte und Schalter
-- ---------------------------------------------------------------------------
select tests.create_location('pending');
select is(pg_temp.mails('antrag_neu'), 0, 'ausgeschaltet: nichts wird vorgemerkt');

select tests.authenticate_as_anon();
select throws_ok('select public.set_emails_enabled(true)', '42501', null, 'ohne Login kein Schalter');
select tests.authenticate_as(tests.id('mia'));
select throws_ok('select * from public.email_outbox', '42501', null, 'Tabelle ist gesperrt');
select throws_ok('select public.set_emails_enabled(true)', 'P0001', 'KEIN_ZUGRIFF', 'Schalter nur für Admins');
select throws_ok('select public.send_test_email()', 'P0001', 'KEIN_ZUGRIFF', 'Probe-Mail nur für Admins');
select throws_ok('select public.get_email_status()', 'P0001', 'KEIN_ZUGRIFF', 'Stand nur für Admins');
select throws_ok('select public.claim_email_batch()', '42501', null, 'abholen nur für den Worker');
select throws_ok('select public.finish_email_batch()', '42501', null, 'zurückmelden nur für den Worker');
select throws_ok(format('select public.block_user(%L, %L, 7)', tests.id('jonas'), 'x'), 'P0001', 'KEIN_ZUGRIFF', 'sperren nur für Admins');

select tests.authenticate_as(tests.id('admin'));
select throws_ok('select public.set_emails_enabled(null)', 'P0001', 'UNGUELTIGE_EINGABE', 'ohne Angabe');
select is(public.set_emails_enabled(true), true, 'eingeschaltet');
select is(public.get_email_status() ->> 'enabled', 'true', 'Stand zeigt den Schalter');

-- ---------------------------------------------------------------------------
-- Standorte
-- ---------------------------------------------------------------------------
select tests.clear_authentication();
select tests.set_id('neu', tests.create_location('pending'));
select results_eq(
  $$ select recipient_user_id, payload ->> 'location_name' from public.email_outbox where kind = 'antrag_neu' $$,
  format('values (%L::uuid, %L)', tests.id('admin'), 'TEST AUTOTEST Standort'),
  'neuer Antrag geht an den Admin'
);

select tests.authenticate_as(tests.id('admin'));
select lives_ok(format('select public.approve_location(%L)', tests.id('neu')), 'freischalten');
select lives_ok(format('select public.reject_location(%L, %L)', tests.id('neu'), 'Adresse stimmt nicht'), 'danach sperren');
select tests.clear_authentication();
select is(
  (select recipient_user_id from public.email_outbox where kind = 'standort_freigeschaltet'),
  tests.location_user(tests.id('neu')), 'Freischaltung geht an den Partner'
);
select is(
  pg_temp.last_payload('standort_abgelehnt'),
  '{"location_name":"TEST AUTOTEST Standort","reason":"Adresse stimmt nicht","was_approved":true}'::jsonb,
  'Sperre mit Begründung'
);
update public.locations set name = name || ' neu' where id = tests.id('neu');
select is(pg_temp.mails('standort_abgelehnt'), 1, 'andere Änderungen lösen nichts aus');

-- ---------------------------------------------------------------------------
-- Absagen
-- ---------------------------------------------------------------------------
select tests.set_id('o1', tests.create_offer(tests.id('loc')));
select tests.create_voucher(tests.id('o1'), tests.id('mia'));
select tests.set_id('v_jonas', tests.create_voucher(tests.id('o1'), tests.id('jonas')));
select tests.authenticate_as(tests.id('jonas'));
select lives_ok(format('select public.cancel_voucher(%L)', tests.id('v_jonas')), 'Jonas storniert selbst');
select tests.authenticate_as(tests.id('loc_user'));
select lives_ok(format('select public.cancel_offer(%L, %L)', tests.id('o1'), 'Koch ist krank'), 'Standort sagt ab');
select tests.clear_authentication();
select results_eq(
  $$ select recipient_user_id, payload ->> 'reason', payload ->> 'paid' from public.email_outbox where kind = 'angebot_abgesagt' $$,
  format('values (%L::uuid, %L, %L)', tests.id('mia'), 'Koch ist krank', 'false'),
  'nur Mia bekommt die Absage, mit Grund'
);

select tests.set_id('o2', tests.create_offer(tests.id('loc')));
select tests.create_voucher(tests.id('o2'), tests.id('mia'));
select tests.authenticate_as(tests.id('admin'));
select lives_ok(format('select public.remove_offer(%L, %L)', tests.id('o2'), 'Falscher Preis'), 'Admin entfernt');
select tests.clear_authentication();
select is(pg_temp.last_payload('angebot_entfernt') ->> 'reason', 'Falscher Preis', 'Partner erfährt den Grund');
select is((select recipient_user_id from public.email_outbox where kind = 'angebot_entfernt'), tests.id('loc_user'), 'und nur der Partner');
select is(pg_temp.mails('angebot_abgesagt'), 2, 'Gast bekommt eine Absage');
select ok(not pg_temp.last_payload('angebot_abgesagt') ? 'reason', 'aber nicht die interne Begründung');

-- ---------------------------------------------------------------------------
-- Bewertungen
-- ---------------------------------------------------------------------------
select tests.set_id('o3', tests.create_offer(tests.id('loc')));
select tests.set_id('v_mia', tests.create_voucher(tests.id('o3'), tests.id('mia'), 1, 'eingeloest'));
select tests.authenticate_as(tests.id('mia'));
select tests.set_id('r_mia', (select id from public.create_review(tests.id('v_mia'), 1, 'TEST AUTOTEST Fies')));
select tests.authenticate_as(tests.id('lea'));
select lives_ok(format('select public.report_review(%L, %L)', tests.id('r_mia'), 'beleidigung'), 'Lea meldet');
select tests.authenticate_as(tests.id('loc_user'));
select lives_ok(format('select public.report_review(%L, %L)', tests.id('r_mia'), 'falsch'), 'Standort meldet auch');
select tests.clear_authentication();
select is(pg_temp.mails('bewertung_gemeldet'), 1, 'eine Mail an den Admin, nicht pro Meldung');

select tests.authenticate_as(tests.id('admin'));
select lives_ok(format('select public.set_review_hidden(%L, true, %L)', tests.id('r_mia'), 'Beleidigung'), 'ausblenden');
select tests.clear_authentication();
select is(
  pg_temp.last_payload('bewertung_ausgeblendet'),
  '{"location_name":"TEST AUTOTEST Standort","reason":"Beleidigung","reported":true}'::jsonb,
  'Autorin erfährt den Grund und dass es eine Meldung gab'
);
select is(pg_temp.mails('meldung_bearbeitet'), 2, 'beide meldenden Personen bekommen eine Antwort');
select is(pg_temp.last_payload('meldung_bearbeitet') ->> 'hidden', 'true', 'mit dem Ergebnis');

-- ---------------------------------------------------------------------------
-- Sperre durch den Admin
-- ---------------------------------------------------------------------------
select tests.authenticate_as(tests.id('admin'));
select throws_ok(format('select public.block_user(%L, %L, 7)', tests.id('mia'), '  '), 'P0001', 'UNGUELTIGE_EINGABE', 'Begründung ist Pflicht');
select throws_ok(format('select public.block_user(%L, %L, 0)', tests.id('mia'), 'x'), 'P0001', 'UNGUELTIGE_EINGABE', 'Dauer mindestens ein Tag');
select throws_ok(format('select public.block_user(%L, %L, 7)', gen_random_uuid(), 'x'), 'P0001', 'KEIN_PROFIL', 'unbekanntes Konto');
select throws_ok(format('select public.block_user(%L, %L, 7)', tests.id('loc_user'), 'x'), 'P0001', 'STATUS_UNGUELTIG', 'Partner nicht');
select throws_ok(format('select public.block_user(%L, %L, 7)', tests.id('admin'), 'x'), 'P0001', 'STATUS_UNGUELTIG', 'Admins auch nicht');
select is(public.block_user(tests.id('mia'), ' Beleidigt andere ', 90), now() + interval '90 days', 'Mia gesperrt');

select tests.clear_authentication();
select is(pg_temp.last_payload('konto_gesperrt') ->> 'reason', 'Beleidigt andere', 'Mail mit Begründung');
select is(pg_temp.last_payload('konto_gesperrt') ->> 'cause', 'admin', 'als Entscheidung des Admins');

select tests.set_id('o4', tests.create_offer(tests.id('loc'), 'einzeltermin', now() - interval '1 hour', now() + interval '1 hour'));
select tests.set_id('v4', tests.create_voucher(tests.id('o4'), tests.id('mia'), 1, 'eingeloest'));
select tests.set_id('loc2', tests.create_location('approved'));
select tests.set_id('o5', tests.create_offer(tests.id('loc2')));
select tests.set_id('v5', tests.create_voucher(tests.id('o5'), tests.id('mia'), 1, 'eingeloest'));
select tests.authenticate_as(tests.id('mia'));
select throws_ok(format('select public.claim_voucher(%L, 1)', tests.id('o5')), 'P0001', 'GESPERRT', 'keine Codes');
select throws_ok(format('select public.create_review(%L, 1, %L)', tests.id('v5'), 'x'), 'P0001', 'GESPERRT', 'keine Bewertungen');

-- No-Shows und deren Rücknahme lassen die Sperre stehen
select tests.clear_authentication();
update public.settings set no_show_limit = 1, block_days = 30;
select tests.set_id('v6', tests.create_voucher(tests.id('o4'), tests.id('mia')));
select tests.authenticate_as(tests.id('loc_user'));
select lives_ok(format('select public.mark_no_show(%L)', tests.id('v6')), 'No-Show während der Sperre');
select tests.clear_authentication();
select is((select blocked_until from public.profiles where id = tests.id('mia')), now() + interval '90 days', 'verkürzt nicht auf 30 Tage');
select tests.authenticate_as(tests.id('loc_user'));
select lives_ok(format('select public.undo_no_show(%L)', tests.id('v6')), 'No-Show zurückgenommen');
select tests.clear_authentication();
select is((select blocked_until from public.profiles where id = tests.id('mia')), now() + interval '90 days', 'Sperre bleibt');
select is(pg_temp.mails('konto_gesperrt'), 1, 'keine zweite Mail');

-- Entsperrt, neu gesperrt, dann alter No-Show zurückgenommen: Zähler darf nicht unter 0
select tests.authenticate_as(tests.id('loc_user'));
select lives_ok(format('select public.mark_no_show(%L)', tests.id('v6')), 'noch ein No-Show');
select tests.authenticate_as(tests.id('admin'));
select lives_ok(format('select public.unblock_user(%L)', tests.id('mia')), 'entsperren');
select tests.clear_authentication();
select results_eq(
  format('select blocked_until, admin_blocked_until, admin_block_reason from public.profiles where id = %L', tests.id('mia')),
  $$ values (null::timestamptz, null::timestamptz, null::text) $$, 'räumt alles ab'
);
select tests.authenticate_as(tests.id('admin'));
select lives_ok(format('select public.block_user(%L, %L, 5)', tests.id('mia'), 'Noch mal'), 'neu gesperrt');
select tests.authenticate_as(tests.id('loc_user'));
select lives_ok(format('select public.undo_no_show(%L)', tests.id('v6')), 'alter No-Show zurückgenommen');
select tests.clear_authentication();
select results_eq(
  format('select no_show_count, blocked_until from public.profiles where id = %L', tests.id('mia')),
  $$ values (0, now() + interval '5 days') $$, 'Zähler 0, Sperre bleibt'
);

-- No-Show-Sperre
select tests.set_id('v7', tests.create_voucher(tests.id('o4'), tests.id('jonas')));
select tests.authenticate_as(tests.id('loc_user'));
select lives_ok(format('select public.mark_no_show(%L)', tests.id('v7')), 'Jonas kam nicht');
select tests.clear_authentication();
select is(pg_temp.last_payload('konto_gesperrt') ->> 'cause', 'no_show', 'auch die automatische Sperre wird erklärt');

-- ---------------------------------------------------------------------------
-- Worker
-- ---------------------------------------------------------------------------
delete from public.email_outbox;
update auth.users set raw_user_meta_data = raw_user_meta_data || '{"locale":"en"}' where id = tests.id('lea');
update auth.users set email_confirmed_at = null where id = tests.id('jonas');
insert into public.email_outbox (kind, recipient_user_id, payload) values
  ('konto_gesperrt', tests.id('mia'), '{}'),
  ('konto_gesperrt', tests.id('lea'), '{}'),
  ('konto_gesperrt', tests.id('jonas'), '{}'),
  ('angebot_abgesagt', tests.id('mia'), jsonb_build_object('ends_at', now() - interval '1 hour'));

create temp table batch as select * from public.claim_email_batch(10);
select results_eq('select first_name, locale from batch order by outbox_id', $$ values ('Mia', 'de'), ('Lea', 'en') $$, 'abgeholt mit Sprache');
select is((select email from batch where first_name = 'Mia'), (select email::text from auth.users where id = tests.id('mia')), 'mit der Adresse des Kontos');
select results_eq(
  $$ select last_error from public.email_outbox where status = 'failed' order by id $$,
  $$ values ('KEINE_ADRESSE'), ('ZU_SPAET') $$, 'unbestätigte Adresse und vergangener Termin fallen raus'
);
select is_empty('select * from public.claim_email_batch(10)', 'nichts doppelt');

select is(
  public.finish_email_batch(
    (select array_agg(outbox_id) from batch where first_name = 'Mia'),
    (select jsonb_agg(jsonb_build_object('id', outbox_id, 'error', 'HTTP_429', 'retry', true)) from batch where first_name = 'Lea')
  ),
  '{"sent":1,"retry":1,"failed":0}'::jsonb, 'eine verschickt, eine später noch einmal'
);
select is(
  (select next_attempt_at from public.email_outbox where recipient_user_id = tests.id('lea')),
  now() + interval '2 minutes', 'nach zwei Minuten'
);
update public.email_outbox set status = 'processing', attempts = 8 where recipient_user_id = tests.id('lea');
select is(
  public.finish_email_batch('{}', (select jsonb_agg(jsonb_build_object('id', outbox_id, 'error', 'HTTP_500')) from batch where first_name = 'Lea')) ->> 'failed',
  '1', 'nach dem achten Versuch ist Schluss'
);

-- Probe-Mail und Stand
select tests.authenticate_as(tests.id('admin'));
select public.set_emails_enabled(false);
select ok(public.send_test_email() > 0, 'Probe-Mail auch bei ausgeschaltetem Versand');
select is(
  public.get_email_status() - 'last_sent_at',
  '{"enabled":false,"waiting":1,"overdue":0,"sent_7d":1,"errors_7d":[{"error":"HTTP_500","count":1},{"error":"KEINE_ADRESSE","count":1},{"error":"ZU_SPAET","count":1}]}'::jsonb,
  'Stand'
);

-- Aufräumen
select tests.clear_authentication();
update public.email_outbox set created_at = now() - interval '31 days' where status <> 'pending';
select is((private.run_cleanup() ->> 'emails')::int, 4, 'Erledigte sind nach 30 Tagen weg');
select is((select count(*)::int from public.email_outbox), 1, 'Wartende bleiben');

select * from finish();
