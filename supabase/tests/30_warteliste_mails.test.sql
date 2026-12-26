-- Mails an die Warteliste: Adresse bestätigen, Mail zum Start, Probe, Aufräumen
select no_plan();

select tests.set_id('admin', tests.create_admin());
select tests.set_id('mia', tests.create_nutzer('Mia'));

-- Leere Schlange, Versand aus (alles in der Test-Transaktion)
delete from public.waitlist_entries;
delete from public.email_outbox;
update private.waitlist_state set last_number = 0;
update public.settings set launch_at = null, emails_enabled = false;

create table tests.places (k text primary key, token uuid, number integer, mail_sent boolean);
grant select, insert on tests.places to anon, authenticated;

create function tests.join(p_key text, p_locale text default 'de')
returns void language sql as $$
  insert into tests.places (k, token, number, mail_sent)
  select p_key, j.token, j.number, j.mail_sent
  from public.join_waitlist(p_key || '@autotest.example', 'muenster', '00a1b2', p_locale) j;
$$;
create function tests.token(p_key text)
returns uuid language sql stable as $$ select token from tests.places where k = p_key $$;
-- Was in der Mail steht. Lesen darf das sonst niemand, deshalb security definer.
create function tests.mail_token(p_key text)
returns uuid language sql stable security definer as $$
  select e.mail_token from public.waitlist_entries e where e.email = p_key || '@autotest.example'
$$;
create function tests.mails(p_key text, p_kind text default 'warteliste_bestaetigung')
returns integer language sql stable security definer as $$
  select count(*)::int
  from public.email_outbox o
  join public.waitlist_entries e on e.number = o.waitlist_number
  where e.email = p_key || '@autotest.example' and o.kind::text = p_kind
$$;
-- Der Worker verschickt alles, was fällig ist
create function tests.deliver()
returns integer language sql security definer as $$
  with batch as (select outbox_id from public.claim_email_batch(100))
  select (public.finish_email_batch((select array_agg(outbox_id) from batch)) ->> 'sent')::int
$$;
grant execute on all functions in schema tests to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Versand aus: Alles geht, nur ohne Mail
-- ---------------------------------------------------------------------------
select tests.authenticate_as_anon();
select tests.join('eins');
select results_eq(
  $$ select number, mail_sent from tests.places $$, $$ values (1, false) $$, 'Platz ohne Mail'
);
select results_eq(
  $$ select confirmed, unconfirmed_email from public.get_waitlist_entry(tests.token('eins')) $$,
  $$ values (false, null::text) $$, 'nichts zu bestätigen'
);
select is(public.resend_waitlist_confirmation(tests.token('eins')), false, 'noch einmal schicken geht nicht');

-- Beim Einschalten wird die Bestätigung nachgeholt
select tests.authenticate_as(tests.id('admin'));
select is(public.set_emails_enabled(true), true, 'eingeschaltet');
select is(tests.mails('eins'), 1, 'wer schon ansteht, bekommt jetzt die Mail');
select is(public.set_emails_enabled(true), true, 'noch einmal eingeschaltet');
select is(tests.mails('eins'), 1, 'aber nur eine');

-- ---------------------------------------------------------------------------
-- Bestätigung anfordern
-- ---------------------------------------------------------------------------
select tests.authenticate_as_anon();
select tests.join('zwei', 'en');
select is((select mail_sent from tests.places where k = 'zwei'), true, 'Mail ist unterwegs');
select is(
  (select unconfirmed_email from public.get_waitlist_entry(tests.token('zwei'))), 'zwei@autotest.example',
  'die eigene Adresse, um Tippfehler zu sehen'
);
select results_eq(
  $$ select already_waiting, token, number, mail_sent from public.join_waitlist('Zwei@autotest.example', 'koeln', '00a1b2') $$,
  $$ values (true, null::uuid, null::integer, true) $$, 'gleiche Adresse noch einmal: verrät keinen Platz'
);
select is(public.resend_waitlist_confirmation(tests.token('zwei')), true, 'noch einmal schicken');
select is(tests.mails('zwei'), 1, 'solange eine unterwegs ist, kommt keine zweite dazu');

select tests.clear_authentication();
create temp table batch as select * from public.claim_email_batch(10);
select results_eq(
  'select email, kind::text, locale, first_name, payload from batch order by email',
  $$ select e.email, 'warteliste_bestaetigung', e.locale, null::text,
       jsonb_build_object('number', e.number, 'mail_token', e.mail_token)
     from public.waitlist_entries e order by e.email $$,
  'der Worker bekommt Adresse, Sprache, Nummer und den Schlüssel für den Link'
);
select is(
  (select count(distinct mail_token)::int from public.waitlist_entries where mail_token <> token), 2,
  'jeder Platz hat einen eigenen Schlüssel für die Mail'
);
select public.finish_email_batch((select array_agg(outbox_id) from batch));

-- Höchstens drei Mails pro Adresse und Tag
select tests.authenticate_as_anon();
select is(public.resend_waitlist_confirmation(tests.token('zwei')), true, 'zweite Mail');
select tests.deliver();
select is(
  (select mail_sent from public.join_waitlist('zwei@autotest.example', 'koeln', '00a1b2')), true,
  'dritte Mail, diesmal über das Formular'
);
select tests.deliver();
select is(
  tests.error_code($$ select public.resend_waitlist_confirmation(tests.token('zwei')) $$),
  'ZU_VIELE_MAILS', 'mehr gibt es heute nicht'
);
select results_eq(
  $$ select already_waiting, mail_sent from public.join_waitlist('zwei@autotest.example', 'koeln', '00a1b2') $$,
  $$ values (true, false) $$, 'auch nicht über das Formular'
);
select is(tests.mails('zwei'), 3, 'es bleibt bei drei');
select lives_ok($$ select public.leave_waitlist(tests.token('zwei')) $$, 'austragen');
select is(
  tests.error_code($$ select public.join_waitlist('zwei@autotest.example', 'koeln', '00a1b2') $$),
  'ZU_VIELE_MAILS', 'austragen und neu anstellen hilft nicht'
);
select is((select people from public.get_waitlist_status()), 1, 'dabei entsteht kein Platz ohne Mail');
select tests.join('drei');
select is((select mail_sent from tests.places where k = 'drei'), true, 'andere Adressen betrifft das nicht');
select tests.clear_authentication();
select is(
  (select count(*)::int from public.email_outbox where waitlist_number = 2), 0, 'mit dem Platz sind auch seine Mails weg'
);
select is(
  (select count(*)::int from private.waitlist_attempts where source like '%autotest%'),
  0, 'Adressen stehen dort nirgends im Klartext'
);

-- ---------------------------------------------------------------------------
-- Link aus der Mail
-- ---------------------------------------------------------------------------
select tests.authenticate_as_anon();
select is(public.open_waitlist_entry(tests.mail_token('drei')), tests.token('drei'), 'der Link führt zum Platz');
select is(public.open_waitlist_entry(gen_random_uuid()), null, 'unbekannter Schlüssel: nichts');
select is(public.open_waitlist_entry(tests.token('drei')), null, 'der Schlüssel aus dem Browser gilt hier nicht');
select is(
  (select confirmed from public.get_waitlist_entry(tests.token('drei'))), false, 'Öffnen allein bestätigt nichts'
);
select is(
  tests.error_code($$ select public.confirm_waitlist_entry(tests.token('drei')) $$),
  'WARTEPLATZ_NICHT_GEFUNDEN', 'ohne die Mail lässt sich nichts bestätigen'
);
select is(tests.mails('drei'), 1, 'eine Mail liegt noch im Ausgang');
select lives_ok($$ select public.confirm_waitlist_entry(tests.mail_token('drei')) $$, 'bestätigen');
select results_eq(
  $$ select confirmed, unconfirmed_email from public.get_waitlist_entry(tests.token('drei')) $$,
  $$ values (true, null::text) $$, 'bestätigt, die Adresse kommt nicht mehr mit'
);
select is(tests.mails('drei'), 0, 'die Mail im Ausgang wird nicht mehr gebraucht');
select is(public.resend_waitlist_confirmation(tests.token('drei')), false, 'nichts mehr zu schicken');
select results_eq(
  $$ select already_waiting, mail_sent from public.join_waitlist('drei@autotest.example', 'koeln', '00a1b2') $$,
  $$ values (true, false) $$, 'auch nicht über das Formular'
);

select tests.clear_authentication();
update public.waitlist_entries set confirmed_at = now() - interval '1 day' where number = 3;
select lives_ok($$ select public.confirm_waitlist_entry(tests.mail_token('drei')) $$, 'zweimal bestätigen ist kein Fehler');
select is(
  (select confirmed_at from public.waitlist_entries where number = 3), now() - interval '1 day',
  'es zählt das erste Mal'
);
select is(
  tests.error_code($$ select public.confirm_waitlist_entry(gen_random_uuid()) $$),
  'WARTEPLATZ_NICHT_GEFUNDEN', 'Platz gelöscht oder Link falsch'
);
select is(
  tests.error_code($$ select public.resend_waitlist_confirmation(gen_random_uuid()) $$),
  'WARTEPLATZ_NICHT_GEFUNDEN', 'ohne Platz keine Mail'
);

-- ---------------------------------------------------------------------------
-- Rechte
-- ---------------------------------------------------------------------------
select tests.authenticate_as_anon();
select throws_ok('select public.send_launch_mails()', '42501', null, 'ohne Anmeldung kein Versand');
select throws_ok('select public.send_waitlist_test_mails()', '42501', null, 'ohne Anmeldung keine Probe');
select tests.authenticate_as(tests.id('mia'));
select is(tests.error_code('select public.send_launch_mails()'), 'KEIN_ZUGRIFF', 'Versand nur für Admins');
select is(tests.error_code('select public.send_waitlist_test_mails()'), 'KEIN_ZUGRIFF', 'Probe nur für Admins');
select throws_ok('select private.queue_waitlist_mails(''warteliste_start'', array[1])', '42501', null, 'Helfer sind gesperrt');
select tests.authenticate_as(tests.id('admin'));
select is(
  (select count(confirmed_at)::int + count(launch_mail_at)::int from public.waitlist_entries), 1,
  'Admin sieht, wer bestätigt hat'
);
select throws_ok('select mail_token from public.waitlist_entries', '42501', null, 'aber keine Schlüssel');

-- ---------------------------------------------------------------------------
-- Mail zum Start: erst ab dem Start, nur an Bestätigte, nur einmal
-- ---------------------------------------------------------------------------
select is(tests.error_code('select public.send_launch_mails()'), 'VERSAND_NICHT_MOEGLICH', 'kein Startdatum');
select public.set_launch_at(now() + interval '1 hour');
select is(tests.error_code('select public.send_launch_mails()'), 'VERSAND_NICHT_MOEGLICH', 'Start noch nicht erreicht');
select public.set_launch_at(now());
select public.set_emails_enabled(false);
select is(tests.error_code('select public.send_launch_mails()'), 'VERSAND_NICHT_MOEGLICH', 'Versand ist aus');
select public.set_emails_enabled(true);
select is(tests.error_code('select public.send_launch_mails(0)'), 'UNGUELTIGE_EINGABE', 'null Mails');

select tests.clear_authentication();
delete from public.email_outbox;
insert into public.waitlist_entries (number, email, city, figure, confirmed_at)
select n, 'start' || n || '@autotest.example', 'koeln', '00a1b2', now() from generate_series(101, 199) n;
select tests.authenticate_as(tests.id('admin'));
select results_eq(
  $$ select m ->> 'people', m ->> 'confirmed', m -> 'launch_mails' from public.get_waitlist_metrics() m $$,
  $$ values ('101', '100', '{"sent": 0, "queued": 0, "missing": 100}'::jsonb) $$, 'Stand vorher'
);
select is(public.send_launch_mails(10), 10, 'erst einmal zehn');
select is(public.send_launch_mails(), 90, 'dann der Rest');
select is(public.send_launch_mails(), 0, 'niemand bekommt sie zweimal');

select tests.clear_authentication();
select results_eq(
  $$ select min(waitlist_number), max(waitlist_number), count(*)::int from public.email_outbox
     where kind = 'warteliste_start' group by next_attempt_at, id <= (select min(id) + 9 from public.email_outbox)
     order by 1 $$,
  $$ values (3, 109, 10), (110, 149, 40), (150, 189, 40), (190, 199, 10) $$,
  'vorn in der Schlange zuerst, höchstens 40 in der Minute, ohne Bestätigung nichts'
);
select throws_ok(
  $$ insert into public.email_outbox (kind, waitlist_number) values ('warteliste_start', 3) $$,
  '23505', null, 'auch die Tabelle lässt keine zweite zu'
);
select throws_ok(
  $$ insert into public.email_outbox (kind) values ('test') $$, '23514', null, 'nicht ohne Empfänger'
);
select throws_ok(
  format($$ insert into public.email_outbox (kind, recipient_user_id, waitlist_number) values ('test', %L, 3) $$, tests.id('mia')),
  '23514', null, 'und nicht mit zweien'
);

-- Andere Mails gehen vor
insert into public.email_outbox (kind, recipient_user_id, payload) values ('konto_gesperrt', tests.id('mia'), '{}');
select is(
  (select kind::text from public.claim_email_batch(1)), 'konto_gesperrt', 'die Mail zum Start lässt andere vor'
);

-- Verschickt: steht am Platz, auch wenn der Ausgang geleert ist
drop table batch;
create temp table batch as select * from public.claim_email_batch(1);
select is((select payload ->> 'number' from batch), '3', 'als Erste die kleinste Nummer');
select public.finish_email_batch((select array_agg(outbox_id) from batch));
select is((select launch_mail_at from public.waitlist_entries where number = 3), now(), 'am Platz vermerkt');
delete from public.email_outbox where waitlist_number = 3;
select tests.authenticate_as(tests.id('admin'));
select is(public.send_launch_mails(), 0, 'auch nach dem Aufräumen nicht noch einmal');
select is(
  public.get_waitlist_metrics() -> 'launch_mails', '{"sent": 1, "queued": 99, "missing": 0}'::jsonb, 'Stand unterwegs'
);

-- Tageslimit beim Versanddienst: nicht aufgeben, aber nach zwei Wochen ist Schluss
select tests.clear_authentication();
update public.email_outbox set status = 'processing', attempts = 30 where waitlist_number = 101;
select public.finish_email_batch(
  '{}', (select jsonb_agg(jsonb_build_object('id', id, 'error', 'HTTP_429')) from public.email_outbox where waitlist_number = 101)
);
select results_eq(
  'select status::text, next_attempt_at from public.email_outbox where waitlist_number = 101',
  $$ values ('pending', now() + interval '2 hours') $$, 'auch der 30. Versuch bleibt nicht der letzte'
);
update public.email_outbox set status = 'processing', attempts = 1 where waitlist_number = 102;
select public.finish_email_batch(
  '{}', (select jsonb_agg(jsonb_build_object('id', id, 'error', 'NICHT_FREIGEGEBEN', 'retry', false)) from public.email_outbox where waitlist_number = 102)
);
select is(
  (select status::text from public.email_outbox where waitlist_number = 102), 'failed', 'es sei denn, es hat keinen Sinn'
);
update public.email_outbox set created_at = now() - interval '13 days' where waitlist_number = 103;
update public.email_outbox set created_at = now() - interval '14 days' where waitlist_number = 104;
select count(*) from public.claim_email_batch(5);
select results_eq(
  'select waitlist_number, status::text, last_error from public.email_outbox where waitlist_number in (103, 104) order by 1',
  $$ values (103, 'processing', null::text), (104, 'failed', 'ZU_SPAET') $$, 'nach zwei Wochen ist Schluss'
);
select tests.authenticate_as(tests.id('admin'));
select is(public.get_waitlist_metrics() -> 'launch_mails' ->> 'missing', '2', 'Gescheiterte fehlen wieder');
select is(public.send_launch_mails(), 2, 'und lassen sich noch einmal vormerken');

-- ---------------------------------------------------------------------------
-- Probe an die eigene Adresse
-- ---------------------------------------------------------------------------
select public.set_emails_enabled(false);
select lives_ok('select public.send_waitlist_test_mails()', 'Probe, auch bei ausgeschaltetem Versand');
select tests.clear_authentication();
select results_eq(
  format('select kind::text, payload from public.email_outbox where recipient_user_id = %L order by id', tests.id('admin')),
  $$ values ('warteliste_bestaetigung', '{"number": 42, "test": true}'::jsonb),
            ('warteliste_start', '{"number": 42, "test": true}') $$,
  'beide Mails, ohne Schlüssel zu einem echten Platz'
);

-- ---------------------------------------------------------------------------
-- Aufräumen: Sieben Tage nach der letzten Bestätigungsmail ist der Platz weg
-- ---------------------------------------------------------------------------
delete from public.waitlist_entries;
delete from public.email_outbox;
insert into public.waitlist_entries (number, email, city, figure, confirmed_at) values
  (201, 'abgelaufen@autotest.example', 'koeln', '00a1b2', null),
  (202, 'noch-einmal@autotest.example', 'koeln', '00a1b2', null),
  (203, 'nie-angekommen@autotest.example', 'koeln', '00a1b2', null),
  (204, 'bestaetigt@autotest.example', 'koeln', '00a1b2', now() - interval '6 days'),
  (205, 'unterwegs@autotest.example', 'koeln', '00a1b2', null),
  (206, 'ohne-mail@autotest.example', 'koeln', '00a1b2', null);
insert into public.email_outbox (kind, waitlist_number, status, created_at, sent_at)
select 'warteliste_bestaetigung', v.number, v.status::public.notification_status, now() - v.age, case when v.status = 'sent' then now() - v.age end
from (values
  (201, 'sent', interval '9 days'), (201, 'sent', interval '7 days 1 minute'), (201, 'failed', interval '2 days'),
  (202, 'sent', interval '9 days'), (202, 'sent', interval '6 days 23 hours'),
  (203, 'failed', interval '20 days'),
  (204, 'sent', interval '9 days'),
  (205, 'sent', interval '9 days'), (205, 'pending', interval '1 day')
) v (number, status, age);
select is(private.run_cleanup() ->> 'waitlist_unconfirmed', '1', 'ein Platz ist abgelaufen');
select results_eq(
  'select number from public.waitlist_entries order by number', 'values (202), (203), (204), (205), (206)',
  'wer bestätigt hat, noch Zeit hat oder nie eine Mail bekam, bleibt'
);

select * from finish();
