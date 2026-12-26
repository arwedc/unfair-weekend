-- Warteliste: anstellen, eigener Platz, Begrenzung, Rechte, Admin, Startdatum
select no_plan();

select tests.set_id('admin', tests.create_admin());
select tests.set_id('mia', tests.create_nutzer('Mia'));

-- Leere Schlange, damit die Zahlen stimmen (alles in der Test-Transaktion)
delete from public.waitlist_entries;
update private.waitlist_state set last_number = 0;
update public.settings set launch_at = null, emails_enabled = false;

create table tests.places (k text primary key, token uuid, number integer, ahead integer, already_waiting boolean);
grant select, insert on tests.places to anon, authenticated;

-- Anstellen wie ein Besucher der Website
create function tests.join(p_key text, p_city public.waitlist_city default 'muenster', p_invited_by integer default null)
returns void language sql as $$
  insert into tests.places (k, token, number, ahead, already_waiting)
  select p_key, j.token, j.number, j.ahead, j.already_waiting
  from public.join_waitlist(p_key || '@autotest.example', p_city, '00a1b2', 'de', p_invited_by) j;
$$;
create function tests.token(p_key text)
returns uuid language sql stable as $$ select token from tests.places where k = p_key $$;
create function tests.from_ip(p_ip text)
returns void language sql as $$
  select set_config('request.headers', json_build_object('cf-connecting-ip', p_ip)::text, true);
$$;
grant execute on all functions in schema tests to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Stand vor dem ersten Eintrag
-- ---------------------------------------------------------------------------
select tests.authenticate_as_anon();
select results_eq(
  'select people, people_muenster, people_koeln, next_number, launch_at from public.get_waitlist_status()',
  $$ values (0, 0, 0, 1, null::timestamptz) $$,
  'leere Schlange: niemand da, Nummer 1 ist noch zu haben, Start offen'
);

-- ---------------------------------------------------------------------------
-- Anstellen
-- ---------------------------------------------------------------------------
select tests.join('eins');
select tests.join('zwei', 'koeln', 1);
select tests.join('drei', 'andere', 1);
select tests.join('vier', 'muenster', 999);
select results_eq(
  'select number, ahead, already_waiting, token is not null from tests.places order by number',
  $$ values (1, 0, false, true), (2, 1, false, true), (3, 2, false, true), (4, 3, false, true) $$,
  'fortlaufende Nummern, jede mit eigenem Token'
);
select results_eq(
  'select people, people_muenster, people_koeln, next_number from public.get_waitlist_status()',
  $$ values (4, 2, 1, 5) $$,
  'der Stand zählt mit'
);

select results_eq(
  $$ select already_waiting, token, number, ahead from public.join_waitlist('  Eins@Autotest.example ', 'koeln', '00a1b2') $$,
  $$ values (true, null::uuid, null::integer, null::integer) $$,
  'gleiche Adresse, andere Schreibweise: steht schon an, ohne Nummer und Token zu verraten'
);
select is((select next_number from public.get_waitlist_status()), 5, 'dabei geht keine Nummer verloren');

select is(
  tests.error_code($$ select public.join_waitlist('keine-adresse', 'koeln', '00a1b2') $$),
  'UNGUELTIGE_EINGABE', 'ungültige E-Mail-Adresse'
);
select is(
  tests.error_code($$ select public.join_waitlist(null, 'koeln', '00a1b2') $$),
  'UNGUELTIGE_EINGABE', 'keine E-Mail-Adresse'
);
select is(
  tests.error_code(format('select public.join_waitlist(%L, %L, %L)', repeat('a', 250) || '@b.de', 'koeln', '00a1b2')),
  'UNGUELTIGE_EINGABE', 'zu lange E-Mail-Adresse'
);
select is(
  tests.error_code($$ select public.join_waitlist('ohne-stadt@autotest.example', null, '00a1b2') $$),
  'UNGUELTIGE_EINGABE', 'keine Stadt'
);
select throws_ok(
  $$ select public.join_waitlist('figur@autotest.example', 'koeln', '<script>') $$,
  '23514', null, 'unbekannte Figur'
);
select throws_ok(
  $$ select public.join_waitlist('sprache@autotest.example', 'koeln', '00a1b2', 'fr') $$,
  '23514', null, 'unbekannte Sprache'
);
select is((select next_number from public.get_waitlist_status()), 5, 'fehlgeschlagene Versuche verbrauchen keine Nummer');

-- ---------------------------------------------------------------------------
-- Eigener Platz
-- ---------------------------------------------------------------------------
select results_eq(
  $$ select number, figure, city, categories, ahead, behind, invited from public.get_waitlist_entry(tests.token('eins')) $$,
  $$ values (1, '00a1b2', 'muenster'::public.waitlist_city, '{}'::public.offer_category[], 0, 3, 2) $$,
  'eigener Platz mit Leuten davor, dahinter und mitgebracht'
);
select is_empty(
  'select * from public.get_waitlist_entry(gen_random_uuid())', 'fremdes Token: nichts'
);

select lives_ok(
  $$ select public.update_waitlist_entry(tests.token('zwei'), 'ffff00', array['kultur_events', 'kochen_essen', 'kultur_events']::public.offer_category[]) $$,
  'Figur und Interessen ändern'
);
select results_eq(
  $$ select figure, categories from public.get_waitlist_entry(tests.token('zwei')) $$,
  $$ values ('ffff00', array['kultur_events', 'kochen_essen']::public.offer_category[]) $$,
  'geändert, Doppelte zählen einmal, die Reihenfolge bleibt'
);
select lives_ok(
  $$ select public.update_waitlist_entry(tests.token('zwei'), p_figure => '123456') $$, 'nur die Figur ändern'
);
select results_eq(
  $$ select figure, cardinality(categories) from public.get_waitlist_entry(tests.token('zwei')) $$,
  $$ values ('123456', 2) $$, 'die Interessen bleiben dabei'
);
select lives_ok(
  $$ select public.update_waitlist_entry(tests.token('zwei'), p_categories => '{}') $$, 'Interessen leeren'
);
select is(
  (select categories from public.get_waitlist_entry(tests.token('zwei'))),
  '{}'::public.offer_category[], 'Interessen sind leer'
);
select is(
  tests.error_code($$ select public.update_waitlist_entry(gen_random_uuid(), '123456') $$),
  'WARTEPLATZ_NICHT_GEFUNDEN', 'fremdes Token kann nichts ändern'
);

-- ---------------------------------------------------------------------------
-- Schlange: Nummer, Figur und Kategorie, sonst nichts
-- ---------------------------------------------------------------------------
select public.update_waitlist_entry(tests.token('drei'), p_categories => array['sport_bewegung']::public.offer_category[]);
select results_eq(
  'select number, figure, category, invited from public.list_waitlist_figures()',
  $$ values
    (1, '00a1b2', null::public.offer_category, 2), (2, '123456', null, 0),
    (3, '00a1b2', 'sport_bewegung', 0), (4, '00a1b2', null, 0) $$,
  'alle Figuren nach Nummer, mit der Zahl der Mitgebrachten'
);
select results_eq(
  'select number, figure, category from public.get_waitlist_figure(3)',
  $$ values (3, '00a1b2', 'sport_bewegung'::public.offer_category) $$, 'eine Figur für den Einladungslink'
);
select is(
  (select invited from public.get_waitlist_figure(1)), 2, 'auch der Einladungslink zeigt, wen jemand mitgebracht hat'
);
select is_empty('select * from public.get_waitlist_figure(999)', 'unbekannte Nummer: nichts');

-- Austragen: Die eigene Nummer kommt nicht wieder, wer eingeladen hat, bleibt
select lives_ok($$ select public.leave_waitlist(tests.token('eins')) $$, 'austragen');
select lives_ok($$ select public.leave_waitlist(tests.token('eins')) $$, 'zweimal austragen ist kein Fehler');
select is_empty($$ select * from public.get_waitlist_entry(tests.token('eins')) $$, 'der Platz ist weg');
select results_eq(
  'select people, next_number from public.get_waitlist_status()',
  $$ values (3, 5) $$, 'einer weniger, die Nummern zählen weiter'
);
select is(
  (select ahead from public.get_waitlist_entry(tests.token('zwei'))), 0, 'alle dahinter rücken auf'
);
select results_eq(
  $$ select already_waiting, number from public.join_waitlist('eins@autotest.example', 'muenster', '00a1b2') $$,
  $$ values (false, 5) $$, 'wer zurückkommt, stellt sich hinten an'
);

select tests.clear_authentication();
select is(
  (select array_agg(invited_by order by number) from public.waitlist_entries),
  array[null, null, null, null]::integer[], 'unbekannte und ausgetretene Einladende stehen nirgends mehr'
);

-- ---------------------------------------------------------------------------
-- Lange Schlange: nur Anfang und Ende
-- ---------------------------------------------------------------------------
insert into public.waitlist_entries (number, email, city, figure)
select n, n || '@autotest-lang.example', 'koeln', '00a1b2' from generate_series(1001, 1500) n;
select results_eq(
  'select count(*)::int, min(number), max(number) from public.list_waitlist_figures()',
  $$ values (360, 2, 1500) $$, 'höchstens 360 Figuren'
);
select is(
  (select count(*)::int from public.list_waitlist_figures() where number between 1117 and 1260),
  0, 'die Mitte fehlt'
);
delete from public.waitlist_entries where number > 1000;

-- ---------------------------------------------------------------------------
-- Partner: nur freigeschaltet und mit eigenem Zugang, je Unternehmen einmal
-- ---------------------------------------------------------------------------
create temp table before as select partners from public.get_waitlist_status();
select tests.set_id('partner', tests.create_location('approved'));
select tests.set_id('zweiter', tests.create_location('approved'));
select tests.set_id('offen', tests.create_location('pending'));
select tests.set_id('ohne_konto', tests.create_location('approved'));
update public.locations set company_id = (select company_id from public.locations where id = tests.id('partner'))
where id = tests.id('zweiter');
update public.locations set account_user_id = null where id = tests.id('ohne_konto');
select is(
  (select s.partners - b.partners from public.get_waitlist_status() s, before b),
  1, 'zwei Standorte eines Unternehmens zählen einmal, Anträge und Standorte ohne Zugang gar nicht'
);

-- ---------------------------------------------------------------------------
-- Begrenzung je Internetanschluss
-- ---------------------------------------------------------------------------
select tests.from_ip('203.0.113.7');
select tests.authenticate_as_anon();
select is(
  (
    select count(j.number)::int
    from generate_series(1, 40) n
    cross join lateral public.join_waitlist('viele' || n || '@autotest.example', 'koeln', '00a1b2') j
  ),
  40, '40 Leute am selben Anschluss, etwa im Hörsaal'
);
select is(
  tests.error_code($$ select public.join_waitlist('zuviel@autotest.example', 'koeln', '00a1b2') $$),
  'ZU_VIELE_VERSUCHE', 'nach 40 Versuchen in 10 Minuten ist Pause'
);
select is(
  tests.error_code($$ select public.join_waitlist('viele1@autotest.example', 'koeln', '00a1b2') $$),
  'ZU_VIELE_VERSUCHE', 'auch für Adressen, die schon anstehen'
);
select tests.from_ip('203.0.113.8');
select is(
  tests.error_code($$ select public.join_waitlist('nachbar@autotest.example', 'koeln', '00a1b2') $$),
  null, 'andere Anschlüsse betrifft das nicht'
);

select tests.clear_authentication();
select is(private.client_network(), '203.0.113.8', 'Anschluss bei IPv4: die Adresse');
select tests.from_ip('2001:db8:1:2:3:4:5:6');
select is(private.client_network(), '2001:db8:1:2::', 'Anschluss bei IPv6: das /64-Netz');
select tests.from_ip('quatsch');
select is(private.client_network(), 'unbekannt', 'unlesbare Adresse');
select set_config('request.headers', '{"x-forwarded-for":"198.51.100.4, 10.0.0.1"}', true);
select is(private.client_network(), '198.51.100.4', 'ohne cf-connecting-ip die erste Adresse aus x-forwarded-for');
select set_config('request.headers', '', true);
select is(private.client_network(), 'unbekannt', 'ohne Kopfzeilen');
select is(
  (select count(*)::int from private.waitlist_attempts where source like '%203.0.113%'),
  0, 'Adressen stehen nirgends im Klartext'
);

insert into private.waitlist_attempts (window_start, source)
values (now() - interval '25 hours', 'alt'), (now() - interval '23 hours', 'neu');
select private.run_cleanup();
select is(
  (select array_agg(source) from private.waitlist_attempts where source in ('alt', 'neu')),
  array['neu'], 'Prüfsummen sind nach einem Tag weg'
);

-- ---------------------------------------------------------------------------
-- Rechte
-- ---------------------------------------------------------------------------
select tests.authenticate_as_anon();
select throws_ok('select email from public.waitlist_entries', '42501', null, 'ohne Anmeldung: Tabelle gesperrt');

select tests.authenticate_as(tests.id('mia'));
select is((select count(number)::int from public.waitlist_entries), 0, 'Nutzer: sieht keine Einträge');
select is(tests.error_code('select public.get_waitlist_metrics()'), 'KEIN_ZUGRIFF', 'Nutzer: keine Zahlen');
select is(tests.error_code('select public.remove_waitlist_entry(2)'), 'KEIN_ZUGRIFF', 'Nutzer: kann niemanden entfernen');
select is(tests.error_code('select public.set_launch_at(now())'), 'KEIN_ZUGRIFF', 'Nutzer: kann den Start nicht ändern');

select tests.authenticate_as(tests.id('admin'));
select is(
  (select email from public.waitlist_entries where number = 2), 'zwei@autotest.example', 'Admin: liest die Einträge'
);
select throws_ok('select token from public.waitlist_entries', '42501', null, 'Admin: liest keine Tokens');
select throws_ok('delete from public.waitlist_entries', '42501', null, 'Admin: löscht nur per RPC');

-- ---------------------------------------------------------------------------
-- Admin
-- ---------------------------------------------------------------------------
select tests.clear_authentication();
delete from public.waitlist_entries where number > 5;
update public.waitlist_entries set created_at = now() - interval '2 days' where number = 2;
update public.waitlist_entries set invited_by = 3 where number = 4;
select tests.authenticate_as(tests.id('admin'));
select is(
  public.get_waitlist_metrics(),
  '{
    "people": 4, "confirmed": 0, "invited": 1, "last_24h": 3,
    "by_city": {"muenster": 2, "koeln": 1, "andere": 1},
    "by_category": {
      "kochen_essen": 0, "sport_bewegung": 1, "kreativ_workshops": 0,
      "wellness_beauty": 0, "kultur_events": 0, "sonstiges": 0
    },
    "launch_mails": {"sent": 0, "queued": 0, "missing": 0}
  }'::jsonb,
  'Zahlen für den Admin'
);
select lives_ok('select public.remove_waitlist_entry(3)', 'Eintrag entfernen');
select is(
  tests.error_code('select public.remove_waitlist_entry(3)'), 'WARTEPLATZ_NICHT_GEFUNDEN', 'gibt es nicht mehr'
);
select is((select people from public.get_waitlist_status()), 3, 'einer weniger');

select is(
  public.set_launch_at('2027-03-01 18:00+01'), '2027-03-01 18:00+01'::timestamptz, 'Startdatum setzen'
);
select results_eq(
  'select launch_at, updated_by from public.settings',
  $$ values ('2027-03-01 18:00+01'::timestamptz, tests.id('admin')) $$, 'gespeichert, mit Konto'
);
select tests.authenticate_as_anon();
select is(
  (select launch_at from public.get_waitlist_status()), '2027-03-01 18:00+01'::timestamptz, 'alle sehen das Startdatum'
);
select tests.authenticate_as(tests.id('admin'));
select is(public.set_launch_at(), null, 'Startdatum zurücknehmen');
select is((select launch_at from public.get_waitlist_status()), null, 'wieder offen');

select * from finish();
