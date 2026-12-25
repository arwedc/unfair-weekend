-- Bewertungen melden: wer, was die meldende Person danach sieht, Bearbeitung durch den Admin
select no_plan();

select tests.set_id('loc', tests.create_location('approved'));
select tests.set_id('loc_user', tests.location_user(tests.id('loc')));
select tests.set_id('admin', tests.create_admin());
select tests.set_id('mia', tests.create_nutzer('Mia'));
select tests.set_id('jonas', tests.create_nutzer('Jonas'));
select tests.set_id('lea', tests.create_nutzer('Lea'));

select tests.set_id('offer', tests.create_offer(tests.id('loc')));
select tests.set_id('v_mia', tests.create_voucher(tests.id('offer'), tests.id('mia'), 1, 'eingeloest'));
select tests.set_id('v_jonas', tests.create_voucher(tests.id('offer'), tests.id('jonas'), 1, 'eingeloest'));

select tests.authenticate_as(tests.id('mia'));
select tests.set_id('r_mia', (select id from public.create_review(tests.id('v_mia'), 1, 'TEST AUTOTEST Fies')));
select tests.authenticate_as(tests.id('jonas'));
select tests.set_id('r_jonas', (select id from public.create_review(tests.id('v_jonas'), 5, 'TEST AUTOTEST Schön')));

create function pg_temp.visible() returns integer language sql as $$
  select count(*)::int from public.list_location_reviews(tests.id('loc'));
$$;

-- ---------------------------------------------------------------------------
-- report_review
-- ---------------------------------------------------------------------------
select tests.authenticate_as_anon();
select throws_ok(format('select public.report_review(%L, %L)', tests.id('r_mia'), 'spam'), '42501', null, 'Ohne Login keine Rechte');
select throws_ok('select public.get_my_review_reports()', '42501', null, 'auch nicht zum Lesen der eigenen');

select tests.authenticate_as(tests.id('lea'));
select throws_ok(format('select public.report_review(%L, null)', tests.id('r_mia')), 'P0001', 'UNGUELTIGE_EINGABE', 'Grund ist Pflicht');
select throws_ok(format('select public.report_review(%L, %L, %L)', tests.id('r_mia'), 'spam', repeat('x', 501)), 'P0001', 'UNGUELTIGE_EINGABE', 'Text über 500 Zeichen');
select throws_ok(format('select public.report_review(%L, %L)', gen_random_uuid(), 'spam'), 'P0001', 'BEWERTUNG_NICHT_GEFUNDEN', 'unbekannte Bewertung');
select throws_ok('select count(*) from public.review_reports', '42501', null, 'Tabelle ist gesperrt');
select is_empty('select * from public.get_my_review_reports()', 'noch keine eigenen Meldungen');

select is(pg_temp.visible(), 2, 'vorher sieht Lea beide Bewertungen');
select lives_ok(format('select public.report_review(%L, %L, %L)', tests.id('r_mia'), 'beleidigung', '  Beschimpft das Team  '), 'Lea meldet');
select lives_ok(format('select public.report_review(%L, %L)', tests.id('r_mia'), 'spam'), 'zweimal melden ist kein Fehler');
select is(pg_temp.visible(), 1, 'danach sieht sie die gemeldete nicht mehr');

select tests.authenticate_as(tests.id('mia'));
select throws_ok(format('select public.report_review(%L, %L)', tests.id('r_mia'), 'spam'), 'P0001', 'UNGUELTIGE_EINGABE', 'die eigene nicht');
select is(pg_temp.visible(), 2, 'für andere bleibt sie sichtbar');
select tests.authenticate_as_anon();
select is(pg_temp.visible(), 2, 'auch ohne Login');

select tests.authenticate_as(tests.id('loc_user'));
select lives_ok(format('select public.report_review(%L, %L)', tests.id('r_mia'), 'falsch'), 'auch der Standort kann melden');
select lives_ok(format('select public.report_review(%L, %L)', tests.id('r_jonas'), 'sonstiges'), 'Standort meldet die zweite');

select results_eq(
  'select review_id, resolved_at is null from public.get_my_review_reports() order by review_id',
  format('select id, true from unnest(array[%L, %L]::uuid[]) id order by id', tests.id('r_mia'), tests.id('r_jonas')),
  'Standort sieht seine beiden Meldungen als offen, Leas nicht'
);

select tests.clear_authentication();
select results_eq(
  format('select reason::text, comment from public.review_reports where reporter_id = %L', tests.id('lea')),
  $$ values ('beleidigung', 'Beschimpft das Team') $$,
  'gespeichert ist die erste Meldung, Text getrimmt'
);

-- ---------------------------------------------------------------------------
-- Admin: Liste, verwerfen, ausblenden
-- ---------------------------------------------------------------------------
select tests.authenticate_as(tests.id('loc_user'));
select throws_ok('select public.list_reported_reviews()', 'P0001', 'KEIN_ZUGRIFF', 'nur Admins sehen Meldungen');
select throws_ok(format('select public.dismiss_review_reports(%L)', tests.id('r_mia')), 'P0001', 'KEIN_ZUGRIFF', 'nur Admins verwerfen');

select tests.authenticate_as(tests.id('admin'));
select is(
  (select row(rating, author_name, location_name, report_count)::text
   from public.list_reported_reviews() where review_id = tests.id('r_mia')),
  '(1,"Mia A.","TEST AUTOTEST Standort",2)', 'Bewertung mit zwei Meldungen'
);
select ok(
  (select reports @> jsonb_build_array(jsonb_build_object('reason', 'beleidigung', 'comment', 'Beschimpft das Team'))
     and (reports -> 0 ->> 'reporter_email') like 'autotest%'
   from public.list_reported_reviews() where review_id = tests.id('r_mia')),
  'Grund, Text und E-Mail für die Antwort'
);
select is(
  (public.get_operating_status() ->> 'reported_reviews')::int,
  (select count(*)::int from public.list_reported_reviews()),
  'Betriebsstatus zählt Bewertungen, nicht Meldungen'
);

select is(public.dismiss_review_reports(tests.id('r_jonas')), 1, 'Meldung verwerfen');
select is(public.dismiss_review_reports(tests.id('r_jonas')), 0, 'zweites Mal: nichts mehr offen');
select is(
  (select count(*)::int from public.list_reported_reviews() where review_id = tests.id('r_jonas')),
  0, 'verworfene Meldung ist aus der Liste'
);

select isnt((select hidden_at from public.set_review_hidden(tests.id('r_mia'), true, 'Beleidigend')), null, 'ausblenden');
select is(
  (select count(*)::int from public.list_reported_reviews() where review_id = tests.id('r_mia')),
  0, 'Ausblenden erledigt die Meldungen mit'
);
select tests.clear_authentication();
select is(
  (select array_agg(distinct resolved_by) from public.review_reports where review_id in (tests.id('r_mia'), tests.id('r_jonas'))),
  array[tests.id('admin')], 'wer bearbeitet hat, ist gespeichert'
);

select tests.authenticate_as(tests.id('loc_user'));
select is(
  (select count(*)::int from public.get_my_review_reports() where resolved_at is not null),
  2, 'wer gemeldet hat, sieht: beide bearbeitet'
);

select tests.authenticate_as(tests.id('jonas'));
select is(pg_temp.visible(), 1, 'ausgeblendet für alle');
select throws_ok(format('select public.report_review(%L, %L)', tests.id('r_mia'), 'spam'), 'P0001', 'BEWERTUNG_NICHT_GEFUNDEN', 'Ausgeblendete lassen sich nicht melden');

-- Nach dem Verwerfen meldet dieselbe Person nicht noch einmal neu
select tests.authenticate_as(tests.id('loc_user'));
select lives_ok(format('select public.report_review(%L, %L)', tests.id('r_jonas'), 'spam'), 'erneut melden');
select tests.authenticate_as(tests.id('admin'));
select is(
  (select count(*)::int from public.list_reported_reviews() where review_id = tests.id('r_jonas')),
  0, 'eine verworfene Meldung kommt nicht wieder'
);

-- ---------------------------------------------------------------------------
-- Kontolöschung: Die Meldung bleibt ohne Person, mit der Bewertung geht sie
-- ---------------------------------------------------------------------------
select tests.authenticate_as(tests.id('lea'));
select lives_ok(format('select public.report_review(%L, %L)', tests.id('r_jonas'), 'spam'), 'Lea meldet noch eine');
select lives_ok('select public.delete_my_account()', 'Lea löscht ihr Konto');
select tests.authenticate_as(tests.id('admin'));
select is(
  (select reports -> 0 ->> 'reporter_email' from public.list_reported_reviews() where review_id = tests.id('r_jonas')),
  null, 'Meldung bleibt, E-Mail ist weg'
);
select tests.authenticate_as(tests.id('jonas'));
select lives_ok('select public.delete_my_account()', 'Jonas löscht sein Konto samt Bewertung');
select tests.clear_authentication();
select is(
  (select count(*)::int from public.review_reports where review_id = tests.id('r_jonas')),
  0, 'mit der Bewertung verschwinden ihre Meldungen'
);

select * from finish();
