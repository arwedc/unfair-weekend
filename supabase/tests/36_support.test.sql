-- Kundensupport: Zustimmung, KI-Antworten, Übergabe, Postfach, Grenzen, Löschen
select no_plan();

-- Ausgangslage, unabhängig vom Stand im Dev-Projekt
update private.support_settings set ai_enabled = false, ai_max_per_user = 20, ai_max_total = 200;
delete from public.support_conversations;
delete from private.support_ai_calls;
delete from public.email_outbox;
delete from public.notification_outbox;
update public.settings set emails_enabled = true, cancel_deadline_hours = 3, no_show_limit = 2, block_days = 30;
-- Nur der Admin dieses Tests soll zählen
update public.profiles set role = 'nutzer' where role = 'admin';

select tests.set_id('admin', tests.create_admin());
select tests.set_id('loc', tests.create_location('approved'));
select tests.set_id('loc_user', tests.location_user(tests.id('loc')));
select tests.set_id('mia', tests.create_nutzer('Mia'));
select tests.set_id('jonas', tests.create_nutzer('Jonas'));
select tests.set_id('lea', tests.create_nutzer('Lea'));
select tests.set_id('m' || n, gen_random_uuid()) from generate_series(1, 12) n;

create function pg_temp.status(p_user text) returns text language sql as $$
  select c.status::text from public.support_conversations c
  where c.user_id = tests.id(p_user) order by c.last_activity_at desc limit 1;
$$;
create function pg_temp.mails() returns integer language sql as $$
  select count(*)::int from public.email_outbox where kind::text = 'support_anfrage';
$$;
create function pg_temp.keys(p_json jsonb) returns text[] language sql as $$
  select array_agg(k order by k) from jsonb_object_keys(p_json) k;
$$;
-- Antwort der KI, wie sie die Edge Function meldet
create function tests.ki_antwort(p_call_id bigint, p_body text default 'Ja, das geht noch.')
returns uuid language sql security definer as $$
  select public.finish_support_call(
    p_call_id, 'beantwortet', p_body, '[{"kind":"buchungen"}]', false, 'storno',
    '{"model":"test","input_tokens":100,"output_tokens":20,"cache_read_tokens":80,"cache_write_tokens":5}'
  );
$$;
-- Letzter Aufruf einer Person
create function tests.letzter_aufruf(p_user text) returns bigint language sql security definer as $$
  select max(a.id) from private.support_ai_calls a where a.user_id = tests.id(p_user);
$$;
grant execute on function tests.ki_antwort(bigint, text), tests.letzter_aufruf(text) to authenticated;

-- ---------------------------------------------------------------------------
-- Rechte
-- ---------------------------------------------------------------------------
select tests.authenticate_as_anon();
select throws_ok('select * from public.support_conversations', '42501', null, 'ohne Login keine Gespräche');
select throws_ok('select * from public.support_messages', '42501', null, 'ohne Login keine Nachrichten');
select throws_ok('select * from public.get_support_state()', '42501', null, 'ohne Login kein Chat');
select throws_ok($$ select public.send_support_message(null, 'Hallo') $$, '42501', null, 'ohne Login keine Nachricht');

select tests.authenticate_as(tests.id('loc_user'));
select is(tests.error_code('select * from public.get_support_state()'), 'KEIN_ZUGRIFF', 'Partner haben den Chat noch nicht');
select is(tests.error_code($$ select public.send_support_message(null, 'Hallo') $$), 'KEIN_ZUGRIFF', 'Partner schreiben hier nicht');

select tests.authenticate_as(tests.id('mia'));
select throws_ok('select * from private.support_ai_calls', '42501', null, 'Aufrufe der KI sind gesperrt');
select throws_ok('select * from private.support_consents', '42501', null, 'Zustimmungen sind gesperrt');
select throws_ok(
  format('insert into public.support_conversations (user_id) values (%L)', tests.id('mia')), '42501', null,
  'Gespräche legt niemand direkt an'
);
select throws_ok('update public.support_messages set body = null', '42501', null, 'Nachrichten ändert niemand direkt');
select throws_ok('delete from public.support_conversations', '42501', null, 'löschen nur per RPC');
select throws_ok($$ select public.finish_support_call(1, 'fehler') $$, '42501', null, 'Antworten speichert nur die Edge Function');
select throws_ok('select private.support_context(auth.uid())', '42501', null, 'der Kontext ist nicht direkt erreichbar');
select is(tests.error_code('select public.get_support_status()'), 'KEIN_ZUGRIFF', 'Stand nur für Admins');
select is(tests.error_code('select * from public.list_support_conversations()'), 'KEIN_ZUGRIFF', 'Postfach nur für Admins');
select is(tests.error_code('select public.get_support_conversation(gen_random_uuid())'), 'KEIN_ZUGRIFF', 'Gespräch öffnen nur für Admins');
select is(tests.error_code('select * from public.begin_support_draft(gen_random_uuid())'), 'KEIN_ZUGRIFF', 'Entwurf nur für Admins');
select is(tests.error_code($$ select public.reply_support(gen_random_uuid(), 'x') $$), 'KEIN_ZUGRIFF', 'antworten nur für Admins');
select is(tests.error_code('select public.close_support(gen_random_uuid())'), 'KEIN_ZUGRIFF', 'schließen nur für Admins');
select is(tests.error_code('select public.set_support_ai(true)'), 'KEIN_ZUGRIFF', 'Schalter nur für Admins');

-- ---------------------------------------------------------------------------
-- KI aus: Der Weg zum Team geht trotzdem
-- ---------------------------------------------------------------------------
select results_eq(
  'select ai_available, ai_answers_left, consent_version, unread from public.get_support_state()',
  $$ values (false, 20, null::text, false) $$, 'am Anfang: KI aus, nichts zugestimmt'
);
select is(
  tests.error_code($$ select * from public.begin_support_turn(tests.id('m1'), 'Kann ich noch stornieren?') $$),
  'KI_NICHT_VERFUEGBAR', 'ausgeschaltet: keine Frage an die KI'
);
select is(tests.error_code('select public.send_support_message()'), 'UNGUELTIGE_EINGABE', 'nichts zu übergeben');
select is(tests.error_code($$ select public.send_support_message(null, E' \n ') $$), 'UNGUELTIGE_EINGABE', 'leere Nachricht');
select is(
  tests.error_code(format('select public.send_support_message(null, %L)', repeat('x', 1001))),
  'UNGUELTIGE_EINGABE', 'höchstens 1000 Zeichen'
);
select is((select count(*)::int from public.support_conversations), 0, 'Fehler hinterlassen kein leeres Gespräch');

select isnt(public.send_support_message(tests.id('m1'), E'  Mein Code geht nicht.\n', 'en'), null, 'Nachricht ans Team');
select results_eq(
  'select status::text, locale, ai_allowed, waiting_since is not null, handed_over_at is not null from public.support_conversations',
  $$ values ('wartet', 'en', false, true, true) $$, 'wartet aufs Team, ohne KI'
);
select results_eq(
  'select id, author::text, body from public.support_messages',
  format('values (%L::uuid, %L, %L)', tests.id('m1'), 'gast', 'Mein Code geht nicht.'), 'ohne Leerraum am Rand gespeichert'
);
select lives_ok($$ select public.send_support_message(tests.id('m1'), 'Mein Code geht nicht.') $$, 'zweiter Versuch nach Funkloch');
select is((select count(*)::int from public.support_messages), 1, 'legt keine zweite Nachricht an');
select lives_ok($$ select public.send_support_message(tests.id('m2'), 'Er heißt K7Q.') $$, 'etwas ergänzen, ohne Sprache anzugeben');
select is((select count(*)::int from public.support_messages), 2, 'im selben Gespräch');
select throws_ok('select topic from public.support_messages', '42501', null, 'Thema laut KI sieht der Gast nicht');
select throws_ok('select team_user_id from public.support_messages', '42501', null, 'wer vom Team schreibt, auch nicht');

select tests.clear_authentication();
select results_eq(
  $$ select recipient_user_id, payload from public.email_outbox where kind = 'support_anfrage' $$,
  format('values (%L::uuid, %L::jsonb)', tests.id('admin'), '{}'), 'eine Mail an den Admin, ohne Inhalt der Nachricht'
);

-- ---------------------------------------------------------------------------
-- Nur eigene Gespräche
-- ---------------------------------------------------------------------------
select tests.authenticate_as(tests.id('jonas'));
select is((select count(*)::int from public.support_conversations), 0, 'fremde Gespräche unsichtbar');
select is((select count(*)::int from public.support_messages), 0, 'fremde Nachrichten unsichtbar');
select is(
  tests.error_code($$ select public.send_support_message(tests.id('m1'), 'Hallo') $$),
  'UNGUELTIGE_EINGABE', 'fremde Nachricht lässt sich nicht übernehmen'
);
select tests.authenticate_as(tests.id('loc_user'));
select is((select count(*)::int from public.support_conversations), 0, 'Standorte sehen keine Gespräche');
select is((select count(*)::int from public.support_messages), 0, 'Standorte sehen keine Nachrichten');
select tests.authenticate_as(tests.id('admin'));
select is((select count(*)::int from public.support_messages), 2, 'der Admin sieht alle');

-- ---------------------------------------------------------------------------
-- Postfach: antworten
-- ---------------------------------------------------------------------------
select results_eq(
  $$ select status::text, guest_name, locale, last_author::text, last_body, message_count, handed_over, total_count
     from public.list_support_conversations('wartet') $$,
  $$ values ('wartet', 'Mia Autotest', 'en', 'gast', 'Er heißt K7Q.', 2, true, 1) $$, 'Mia wartet'
);
select is((select count(*)::int from public.list_support_conversations('beantwortet')), 0, 'beantwortet ist noch nichts');
select tests.set_id('c_mia', (select conversation_id from public.list_support_conversations()));
select is(public.get_support_status() ->> 'waiting', '1', 'einer wartet');
select is(
  tests.error_code($$ select * from public.begin_support_draft(tests.id('c_mia')) $$),
  'KI_ZUSTIMMUNG_FEHLT', 'kein Entwurf, wenn jemand direkt ans Team schreibt'
);
select is(tests.error_code($$ select public.reply_support(tests.id('c_mia'), ' ') $$), 'UNGUELTIGE_EINGABE', 'leere Antwort');
select is(tests.error_code($$ select public.reply_support(gen_random_uuid(), 'x') $$), 'GESPRAECH_NICHT_GEFUNDEN', 'unbekanntes Gespräch');

-- Mia schreibt weiter, während der Admin tippt: m1 war das Letzte, was er sah
select is(
  public.reply_support(tests.id('c_mia'), 'Welcher Code ist es?', tests.id('m1'), tests.id('m3'))::text,
  'wartet', 'das Neue ist noch offen, also wartet Mia weiter'
);
select is(
  (select waiting_since from public.support_conversations where id = tests.id('c_mia')),
  (select created_at from public.support_messages where id = tests.id('m2')), 'seit ihrer ungelesenen Nachricht'
);
select is(
  public.reply_support(tests.id('c_mia'), 'Jetzt klappt es.', tests.id('m2'), tests.id('m4'))::text,
  'beantwortet', 'alles gelesen: beantwortet'
);
select is(
  public.reply_support(tests.id('c_mia'), 'Jetzt klappt es.', tests.id('m2'), tests.id('m4'))::text,
  'beantwortet', 'zweimal geklickt'
);
select is(
  (select count(*)::int from public.support_messages where author = 'team'), 2, 'schickt die Antwort nur einmal'
);
select is(public.get_support_status() ->> 'waiting', '0', 'niemand wartet mehr');

select tests.clear_authentication();
select is(
  (select count(*)::int from public.notification_outbox where type = 'support_antwort' and recipient_user_id = tests.id('mia') and payload = '{}'),
  2, 'Push an Mia, ohne Inhalt'
);
select results_eq(
  $$ select recipient_user_id, payload ->> 'answer' from public.email_outbox where kind = 'support_antwort' order by id $$,
  format('values (%1$L::uuid, %2$L), (%1$L::uuid, %3$L)', tests.id('mia'), 'Welcher Code ist es?', 'Jetzt klappt es.'),
  'Mail an Mia mit der Antwort'
);

select tests.authenticate_as(tests.id('mia'));
select is((select unread from public.get_support_state()), true, 'Mia sieht: neue Antwort');
select lives_ok($$ select public.mark_support_read(tests.id('m3')) $$, 'nur die erste gesehen');
select is((select unread from public.get_support_state()), true, 'die zweite ist noch neu');
select lives_ok($$ select public.mark_support_read(tests.id('m4')) $$, 'jetzt alles gesehen');
select lives_ok($$ select public.mark_support_read(tests.id('m3')) $$, 'eine ältere macht es nicht rückgängig');
select is((select unread from public.get_support_state()), false, 'nichts mehr neu');

-- Nachfrage geht wieder ans Team, ohne zweite Mail in der Warteschlange
select lives_ok($$ select public.send_support_message(tests.id('m5'), 'Doch nicht.') $$, 'Nachfrage');
select tests.clear_authentication();
select is(pg_temp.status('mia'), 'wartet', 'wartet wieder');
select is(pg_temp.mails(), 1, 'die erste Mail ist noch nicht raus, eine zweite braucht es nicht');
update public.email_outbox set status = 'sent', sent_at = now() - interval '5 minutes' where kind = 'support_anfrage';
select tests.authenticate_as(tests.id('jonas'));
select lives_ok($$ select public.send_support_message(null, 'Ich komme nicht rein.') $$, 'Jonas schreibt auch');
select tests.clear_authentication();
select is(
  (select next_attempt_at from public.email_outbox where kind = 'support_anfrage' and status = 'pending'),
  now() + interval '10 minutes', 'nächste Mail frühestens 15 Minuten nach der letzten'
);
update public.email_outbox set sent_at = now() - interval '1 hour' where kind = 'support_anfrage' and status = 'sent';
delete from public.email_outbox where kind = 'support_anfrage' and status = 'pending';
select tests.authenticate_as(tests.id('lea'));
select lives_ok($$ select public.send_support_message(null, 'Hilfe') $$, 'Lea schreibt eine Stunde später');
select tests.clear_authentication();
select is(
  (select next_attempt_at from public.email_outbox where kind = 'support_anfrage' and status = 'pending'),
  now(), 'dann geht die Mail sofort raus'
);

-- ---------------------------------------------------------------------------
-- Erledigt: Die nächste Frage beginnt ein neues Gespräch
-- ---------------------------------------------------------------------------
select tests.authenticate_as(tests.id('admin'));
select lives_ok($$ select public.close_support(tests.id('c_mia')) $$, 'erledigt');
select is(tests.error_code('select public.close_support(gen_random_uuid())'), 'GESPRAECH_NICHT_GEFUNDEN', 'unbekanntes Gespräch');
select is(public.reply_support(tests.id('c_mia'), 'Noch etwas.')::text, 'beantwortet', 'ohne neueres Gespräch geht es weiter');
select tests.authenticate_as(tests.id('mia'));
select lives_ok('select public.close_my_support_conversation()', 'Mia beendet es selbst');
select lives_ok('select public.close_my_support_conversation()', 'noch einmal ist kein Fehler');
select is((select status::text from public.support_conversations), 'erledigt', 'beendet');

-- ---------------------------------------------------------------------------
-- KI an: erst zustimmen, dann fragen
-- ---------------------------------------------------------------------------
select tests.authenticate_as(tests.id('admin'));
select is(tests.error_code('select public.set_support_ai(null)'), 'UNGUELTIGE_EINGABE', 'ohne Angabe');
select is(tests.error_code('select public.set_support_ai(true, 0)'), 'UNGUELTIGE_EINGABE', 'mindestens eine Antwort');
select is(public.set_support_ai(true, 3, 5), true, 'eingeschaltet, mit engen Grenzen');
select results_eq(
  $$ select s ->> 'ai_enabled', s ->> 'ai_max_per_user', s ->> 'ai_max_total' from public.get_support_status() s $$,
  $$ values ('true', '3', '5') $$, 'steht im Stand'
);

select tests.authenticate_as(tests.id('mia'));
select is(
  tests.error_code($$ select * from public.begin_support_turn(tests.id('m6'), 'Hallo?') $$),
  'KI_ZUSTIMMUNG_FEHLT', 'ohne Zustimmung keine KI'
);
select is(tests.error_code('select public.accept_support_ai(null)'), 'UNGUELTIGE_EINGABE', 'welcher Text?');
select lives_ok($$ select public.accept_support_ai('2027-01') $$, 'zugestimmt');
select results_eq(
  'select ai_available, ai_answers_left, consent_version from public.get_support_state()',
  $$ values (true, 3, '2027-01') $$, 'die App weiß, zu welcher Fassung'
);
select is(
  tests.error_code($$ select * from public.begin_support_turn(null, 'Hallo?') $$), 'UNGUELTIGE_EINGABE', 'ohne Kennung'
);
select is(
  tests.error_code($$ select * from public.begin_support_turn(tests.id('m6'), '') $$), 'UNGUELTIGE_EINGABE', 'leere Frage'
);
select is((select count(*)::int from public.support_conversations), 1, 'noch kein neues Gespräch');

-- ---------------------------------------------------------------------------
-- Was die KI erfährt
-- ---------------------------------------------------------------------------
select tests.clear_authentication();
-- Zwölf Buchungen: zehn alte, dazu je eine nach und vor der Stornofrist
select tests.create_voucher(
  tests.create_offer(tests.id('loc'), 'einzeltermin', now() - interval '20 days', now() - interval '19 days'),
  tests.id('mia'), 1, 'eingeloest'
) from generate_series(1, 10);
select tests.set_id('v_spaet', tests.create_voucher(
  tests.create_offer(tests.id('loc'), 'einzeltermin', now() + interval '2 hours', now() + interval '4 hours'), tests.id('mia')
));
select tests.set_id('v_frueh', tests.create_voucher(
  tests.create_offer(tests.id('loc'), 'einzeltermin', now() + interval '2 days', now() + interval '3 days'), tests.id('mia'), 2
));
update public.profiles set no_show_count = 1 where id = tests.id('mia');

create temp table turn as select * from public.begin_support_turn(gen_random_uuid(), 'x') limit 0;
grant all on turn to authenticated;
select tests.authenticate_as(tests.id('mia'));
insert into turn select * from public.begin_support_turn(tests.id('m6'), 'Kann ich noch stornieren?', 'de');
select tests.clear_authentication();

select is(pg_temp.keys(context), array['account', 'bookings', 'now', 'rules'], 'nur diese Bereiche') from turn;
select is(pg_temp.keys(context -> 'account'), array['blocked_by_team', 'blocked_until', 'no_show_count'], 'zum Konto nur Sperre und No-Shows')
from turn;
select is(
  pg_temp.keys(context -> 'rules'),
  array['block_days', 'cancel_deadline_hours', 'max_active_codes', 'max_codes_per_day', 'no_show_limit', 'payments_enabled'],
  'dazu die Regeln'
) from turn;
select is(
  (select array_agg(distinct pg_temp.keys(b)) from turn, jsonb_array_elements(context -> 'bookings') b),
  array[array[
    'address', 'can_cancel', 'cancel_reason', 'cancel_until', 'ends_at', 'location', 'ref', 'seats', 'starts_at', 'status',
    'title', 'type'
  ]],
  'von jeder Buchung nur diese Angaben'
);
-- Alles, was die KI nicht wissen darf, darf im Text nirgends vorkommen
select is(
  (
    select array_agg(distinct secret.kind)
    from turn t
    cross join public.profiles p
    join auth.users u on u.id = p.id
    join public.vouchers v on v.user_id = p.id
    cross join lateral (values
      ('Token', v.token), ('Kurzcode', v.short_code), ('Code-ID', v.id::text), ('Angebots-ID', v.offer_id::text),
      ('Konto-ID', p.id::text), ('Vorname', p.first_name), ('Nachname', p.last_name), ('E-Mail', u.email)
    ) secret (kind, value)
    where p.id = tests.id('mia') and position(secret.value in t.context::text || t.history::text) > 0
  ),
  null, 'keine Codes, keine IDs, kein Name, keine E-Mail'
);
select ok(
  (select position('TEST AUTOTEST Angebot' in context::text) > 0 and position(tests.id('v_spaet')::text in booking_ids::text) > 0 from turn),
  'Gegenprobe: Was darin steht, findet die Suche auch'
);
select results_eq(
  $$ select jsonb_array_length(context -> 'bookings'), context -> 'bookings' -> 0 ->> 'ref', context -> 'bookings' -> 9 ->> 'ref',
       pg_temp.keys(booking_ids) @> array['B1', 'B10'] from turn $$,
  $$ values (10, 'B1', 'B10', true) $$, 'höchstens zehn Buchungen'
);
select results_eq(
  $$ select b ->> 'ref', (b ->> 'can_cancel')::boolean, (b ->> 'seats')::int, (booking_ids ->> (b ->> 'ref'))::uuid
     from turn, jsonb_array_elements(context -> 'bookings') b where b ->> 'status' = 'aktiv' $$,
  format('values (%L, false, 1, %L::uuid), (%L, true, 2, %L::uuid)', 'B1', tests.id('v_spaet'), 'B2', tests.id('v_frueh')),
  'aktive zuerst, nach Termin. In 2 Stunden: zu spät. In 2 Tagen: geht noch'
);
select is(
  (select (context -> 'bookings' -> 1 ->> 'cancel_until')::timestamptz from turn), now() + interval '2 days' - interval '3 hours',
  'mit der Frist aus den Einstellungen'
);
select results_eq(
  $$ select context -> 'account', context -> 'rules' ->> 'cancel_deadline_hours', history from turn $$,
  $$ values (
    '{"no_show_count":1,"blocked_until":null,"blocked_by_team":false}'::jsonb, '3',
    '[{"author":"gast","body":"Kann ich noch stornieren?"}]'::jsonb
  ) $$, 'Konto, Regel und Frage. Das beendete Gespräch gehört nicht dazu'
);

-- ---------------------------------------------------------------------------
-- Antwort speichern, nicht doppelt fragen, bewerten
-- ---------------------------------------------------------------------------
select tests.authenticate_as(tests.id('mia'));
select is(
  tests.error_code($$ select * from public.begin_support_turn(tests.id('m6'), 'Kann ich noch stornieren?') $$),
  'ANTWORT_LAEUFT', 'nicht zweimal gleichzeitig dieselbe Frage'
);
select is(
  tests.error_code($$ select * from public.begin_support_turn(tests.id('m7'), 'Und morgen?') $$),
  'ANTWORT_LAEUFT', 'auch keine zweite, solange die erste läuft'
);
select tests.set_id('a6', tests.ki_antwort(tests.letzter_aufruf('mia')));
select isnt(tests.id('a6'), null, 'Antwort gespeichert');
select is(tests.ki_antwort(tests.letzter_aufruf('mia')), null, 'dieselbe Meldung noch einmal ändert nichts');
select results_eq(
  $$ select author::text, body, reply_to, buttons, needs_human from public.support_messages where id = tests.id('a6') $$,
  format('values (%L, %L, %L::uuid, %L::jsonb, false)', 'ki', 'Ja, das geht noch.', tests.id('m6'), '[{"kind":"buchungen"}]'),
  'Mia liest die Antwort'
);
select results_eq(
  $$ select answer_id, call_id from public.begin_support_turn(tests.id('m6'), 'Kann ich noch stornieren?') $$,
  format('values (%L::uuid, null::bigint)', tests.id('a6')), 'schon beantwortet: kein neuer Aufruf'
);
select is((select ai_answers_left from public.get_support_state()), 2, 'eine von drei Antworten verbraucht');

select lives_ok($$ select public.rate_support_answer(tests.id('a6'), false) $$, 'nicht hilfreich');
select is((select helpful from public.support_messages where id = tests.id('a6')), false, 'gemerkt');
select is(tests.error_code($$ select public.rate_support_answer(tests.id('m6'), true) $$), 'GESPRAECH_NICHT_GEFUNDEN', 'eigene Nachrichten nicht');
select tests.authenticate_as(tests.id('jonas'));
select is(tests.error_code($$ select public.rate_support_answer(tests.id('a6'), true) $$), 'GESPRAECH_NICHT_GEFUNDEN', 'fremde Antworten nicht');
select lives_ok($$ select public.mark_support_read(tests.id('m4')) $$, 'fremdes Gespräch als gelesen markieren: passiert nichts');

-- ---------------------------------------------------------------------------
-- Fehlschlag: Die Frage bleibt, ein neuer Versuch geht
-- ---------------------------------------------------------------------------
select tests.authenticate_as(tests.id('mia'));
select lives_ok($$ select * from public.begin_support_turn(tests.id('m7'), 'Und morgen?') $$, 'zweite Frage');
select tests.clear_authentication();
select is(public.finish_support_call(tests.letzter_aufruf('mia'), 'fehler', p_error => 'ZEITLIMIT'), null, 'gescheitert');
select is((select count(*)::int from public.support_messages where id = tests.id('m7')), 1, 'die Frage ist gespeichert');
select is(tests.error_code($$ select public.finish_support_call(1, 'egal') $$), 'UNGUELTIGE_EINGABE', 'nur bekannte Ergebnisse');

select tests.authenticate_as(tests.id('mia'));
select results_eq(
  $$ select answer_id, history from public.begin_support_turn(tests.id('m7'), 'egal, der erste Text zählt') $$,
  $$ values (null::uuid, '[{"author":"gast","body":"Kann ich noch stornieren?"},{"author":"ki","body":"Ja, das geht noch."},{"author":"gast","body":"Und morgen?"}]'::jsonb) $$,
  'neuer Versuch mit dem ganzen Verlauf'
);
select is((select count(*)::int from public.support_messages where id = tests.id('m7')), 1, 'ohne zweite Nachricht');

-- ---------------------------------------------------------------------------
-- Übergabe, während die KI noch schreibt
-- ---------------------------------------------------------------------------
select isnt(public.send_support_message(), null, 'ans Team übergeben, ohne weitere Nachricht');
select is(tests.ki_antwort(tests.letzter_aufruf('mia'), 'Zu spät.'), null, 'die Antwort der KI wird verworfen');
select is((select count(*)::int from public.support_messages where body = 'Zu spät.'), 0, 'und nirgends gespeichert');
select is(
  tests.error_code($$ select * from public.begin_support_turn(tests.id('m8'), 'Noch da?') $$), 'GESPRAECH_BEIM_TEAM', 'ab jetzt schweigt die KI'
);
select tests.clear_authentication();
select is(pg_temp.status('mia'), 'wartet', 'liegt beim Team');
select results_eq(
  $$ select outcome, input_tokens, output_tokens, cache_read_tokens, cache_write_tokens, model
     from private.support_ai_calls where user_id = tests.id('mia') order by id $$,
  $$ values ('beantwortet', 100, 20, 80, 5, 'test'), ('fehler', 0, 0, 0, 0, null), ('verworfen', 100, 20, 80, 5, 'test') $$,
  'Kosten stehen auch bei verworfenen Antworten'
);

-- ---------------------------------------------------------------------------
-- Entwurf fürs Team
-- ---------------------------------------------------------------------------
select tests.set_id('c_mia2', (select id from public.support_conversations where user_id = tests.id('mia') and status = 'wartet'));
select tests.authenticate_as(tests.id('admin'));
select results_eq(
  $$ select call_id is not null, locale, jsonb_array_length(history), context -> 'bookings' -> 0 ->> 'ref' from public.begin_support_draft(tests.id('c_mia2')) $$,
  $$ values (true, 'de', 3, 'B1') $$, 'Verlauf und Buchungen, weil Mia die KI gefragt hat'
);
select is(tests.error_code('select * from public.begin_support_draft(gen_random_uuid())'), 'GESPRAECH_NICHT_GEFUNDEN', 'unbekanntes Gespräch');
select results_eq(
  $$ select c -> 'guest' ->> 'first_name', c -> 'guest' ->> 'email' like 'autotest+%', jsonb_array_length(c -> 'messages'),
       c -> 'messages' -> 1 ->> 'topic', c -> 'messages' -> 1 ->> 'helpful', jsonb_array_length(c -> 'bookings'),
       c -> 'bookings' -> 0 ->> 'voucher_id', c -> 'bookings' -> 0 ->> 'short_code' ~ '^[A-Z2-9]{3}-[A-Z2-9]{3}$'
     from public.get_support_conversation(tests.id('c_mia2')) c $$,
  format('values (%L, true, 3, %L, %L, 10, %L, true)', 'Mia', 'storno', 'false', tests.id('v_spaet')),
  'der Admin sieht Gast, Verlauf, Bewertung und Buchungen'
);
select is(tests.error_code('select public.get_support_conversation(gen_random_uuid())'), 'GESPRAECH_NICHT_GEFUNDEN', 'unbekanntes Gespräch');
select results_eq(
  $$ select s ->> 'answers_24h', s ->> 'failed_24h', s ->> 'calls_30d', s ->> 'input_tokens_30d', s ->> 'not_helpful_30d',
       s ->> 'conversations_30d', s ->> 'handed_over_30d' from public.get_support_status() s $$,
  $$ values ('3', '1', '4', '200', '1', '4', '4') $$, 'Verbrauch und Bewertungen'
);
select is(public.get_support_status() -> 'errors_24h', '[{"error":"ZEITLIMIT","count":1}]'::jsonb, 'und warum etwas nicht ging');
select is(
  public.get_support_conversation(tests.id('c_mia2')) -> 'other_conversations' #>> '{0,id}', tests.id('c_mia')::text,
  'frühere Gespräche derselben Person'
);
select is(
  jsonb_array_length(public.get_support_conversation(tests.id('c_mia2')) -> 'other_conversations'), 1, 'nur ihre eigenen'
);
select is(
  tests.error_code($$ select public.reply_support(tests.id('c_mia'), 'Zum alten Gespräch') $$),
  'STATUS_UNGUELTIG', 'nicht im alten Gespräch antworten, wenn ein neues läuft'
);
select results_eq(
  $$ select not_helpful_count, message_count from public.list_support_conversations('wartet') where conversation_id = tests.id('c_mia2') $$,
  $$ values (1, 3) $$, 'das Postfach zeigt schlechte Antworten'
);
select is((select count(*)::int from public.list_support_conversations(null, 2, 1)), 2, 'seitenweise');
select is((select total_count from public.list_support_conversations(null, 1, 0)), 4, 'mit der Gesamtzahl');

-- ---------------------------------------------------------------------------
-- Grenzen
-- ---------------------------------------------------------------------------
select tests.authenticate_as(tests.id('mia'));
select lives_ok('select public.close_my_support_conversation()', 'hat sich erledigt');
select is(
  tests.error_code($$ select * from public.begin_support_turn(tests.id('m8'), 'Neue Frage') $$), 'KI_LIMIT_ERREICHT', 'drei von drei Antworten'
);
select lives_ok('select public.delete_my_support_history()', 'Verlauf löschen');
select is((select count(*)::int from public.support_conversations), 0, 'alles weg');
select is(
  tests.error_code($$ select * from public.begin_support_turn(tests.id('m8'), 'Neue Frage') $$), 'KI_LIMIT_ERREICHT', 'die Grenze bleibt'
);
select isnt(public.send_support_message(tests.id('m8'), 'Dann eben so'), null, 'ans Team geht immer');
select tests.clear_authentication();
select is(
  (select count(*)::int from public.email_outbox where recipient_user_id = tests.id('mia') and kind = 'support_antwort')
    + (select count(*)::int from public.notification_outbox where recipient_user_id = tests.id('mia') and type = 'support_antwort'),
  0, 'auch die Mails und Pushs mit Antworten sind weg'
);

-- Insgesamt fünf: drei von Mia, zwei von Jonas
select tests.authenticate_as(tests.id('jonas'));
select lives_ok('select public.close_my_support_conversation(), public.accept_support_ai($$2027-01$$)', 'Jonas stimmt zu');
select lives_ok($$ select * from public.begin_support_turn(tests.id('m9'), 'Eins') $$, 'vierte Antwort insgesamt');
select isnt(tests.ki_antwort(tests.letzter_aufruf('jonas')), null, 'beantwortet');
select lives_ok($$ select * from public.begin_support_turn(tests.id('m10'), 'Zwei') $$, 'fünfte');
select tests.clear_authentication();
-- Die Function ist abgestürzt und hat sich nie gemeldet
update private.support_ai_calls set created_at = now() - interval '61 seconds' where id = tests.letzter_aufruf('jonas');
select tests.authenticate_as(tests.id('jonas'));
select is((select ai_available from public.get_support_state()), false, 'für heute ist die KI ausgelastet');
select is(
  tests.error_code($$ select * from public.begin_support_turn(tests.id('m10'), 'Zwei') $$), 'KI_NICHT_VERFUEGBAR', 'insgesamt erreicht'
);
select tests.clear_authentication();
update private.support_settings set ai_max_total = 200;
select tests.authenticate_as(tests.id('jonas'));
select is(
  (select call_id is not null from public.begin_support_turn(tests.id('m10'), 'Zwei')), true, 'nach einer Minute geht ein neuer Versuch'
);

-- Aufs Gespräch der KI folgt nach 40 Nachrichten Schluss
select tests.clear_authentication();
insert into public.support_messages (conversation_id, author, body)
select c.id, 'gast', 'Nachricht' from public.support_conversations c, generate_series(1, 38)
where c.user_id = tests.id('jonas') and c.status = 'offen';
delete from public.support_conversations where user_id = tests.id('jonas') and status = 'erledigt';
select tests.authenticate_as(tests.id('jonas'));
select is(
  tests.error_code($$ select public.send_support_message(tests.id('m11'), 'Noch eine') $$), 'ZU_VIELE_NACHRICHTEN', 'höchstens 40 am Tag'
);
select isnt(public.send_support_message(tests.id('m10')), null, 'übergeben geht trotzdem, auch mit der letzten Frage an die KI');
select is((select status::text from public.support_conversations), 'wartet', 'liegt beim Team');

-- ---------------------------------------------------------------------------
-- Zustimmung zurücknehmen
-- ---------------------------------------------------------------------------
select tests.clear_authentication();
select tests.set_id('c_jonas', (select id from public.support_conversations where user_id = tests.id('jonas')));
select is((select ai_allowed from public.support_conversations where id = tests.id('c_jonas')), true, 'Jonas hat die KI gefragt');
select tests.authenticate_as(tests.id('jonas'));
select lives_ok('select public.revoke_support_ai()', 'zurückgenommen');
select is((select consent_version from public.get_support_state()), null, 'keine Zustimmung mehr');
select lives_ok('select public.close_my_support_conversation()', 'beendet');
select is(
  tests.error_code($$ select * from public.begin_support_turn(tests.id('m11'), 'Hallo') $$), 'KI_ZUSTIMMUNG_FEHLT', 'keine KI mehr'
);
select tests.authenticate_as(tests.id('admin'));
select is(tests.error_code($$ select * from public.begin_support_draft(tests.id('c_jonas')) $$), 'KI_ZUSTIMMUNG_FEHLT', 'auch kein Entwurf');
select tests.authenticate_as(tests.id('jonas'));
select lives_ok($$ select public.accept_support_ai('2027-02') $$, 'wieder zugestimmt');
select is((select consent_version from public.get_support_state()), '2027-02', 'zur neuen Fassung');

-- ---------------------------------------------------------------------------
-- Aufräumen
-- ---------------------------------------------------------------------------
select tests.clear_authentication();
delete from public.support_conversations;
insert into public.support_conversations (user_id, status, waiting_since, handed_over_at, last_activity_at)
values
  (tests.id('mia'), 'offen', null, null, now() - interval '25 hours'),
  (tests.id('jonas'), 'beantwortet', null, now(), now() - interval '8 days'),
  (tests.id('lea'), 'wartet', now(), now(), now() - interval '100 days'),
  (tests.id('mia'), 'erledigt', null, null, now() - interval '89 days'),
  (tests.id('mia'), 'erledigt', null, null, now() - interval '91 days'),
  (tests.id('jonas'), 'erledigt', null, now(), now() - interval '11 months'),
  (tests.id('jonas'), 'erledigt', null, now(), now() - interval '13 months');
update private.support_ai_calls set created_at = now() - interval '3 days' where user_id = tests.id('mia');
select results_eq(
  $$ select r ->> 'support_closed', r ->> 'support_deleted' from private.run_cleanup() r $$,
  $$ values ('2', '2') $$, 'zwei schließen, zwei löschen'
);
select results_eq(
  'select status::text, count(*)::int from public.support_conversations group by 1 order by 1',
  $$ values ('erledigt', 4), ('wartet', 1) $$, 'wer wartet, wartet weiter'
);
select results_eq(
  $$ select count(*) filter (where user_id = tests.id('mia'))::int, count(*) filter (where user_id is null and kind = 'antwort')::int
     from private.support_ai_calls $$,
  $$ values (0, 3) $$, 'alte Aufrufe zählen weiter, aber ohne Person'
);

-- ---------------------------------------------------------------------------
-- Konto löschen
-- ---------------------------------------------------------------------------
select tests.authenticate_as(tests.id('jonas'));
select isnt(public.send_support_message(tests.id('m12'), 'Bitte löschen'), null, 'letzte Nachricht');
select lives_ok('select public.delete_my_account()', 'Konto gelöscht');
select tests.clear_authentication();
select is((select count(*)::int from public.support_messages where id = tests.id('m12')), 0, 'Nachrichten weg');
select is((select count(*)::int from private.support_consents where user_id = tests.id('jonas')), 0, 'Zustimmung weg');
select is((select count(*)::int from private.support_ai_calls where user_id = tests.id('jonas')), 0, 'Aufrufe ohne Person');

select * from finish();
