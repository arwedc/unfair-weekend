-- Mindestversion der App: Format, Rechte, öffentlich lesbar
select no_plan();
update public.settings set min_app_version = null;

select tests.set_id('admin', tests.create_admin());
select tests.set_id('mia', tests.create_nutzer('Mia'));

select tests.authenticate_as(tests.id('admin'));
select is(public.set_min_app_version(' 1.2.0 '), '1.2.0', 'Admin setzt die Mindestversion');
select is(tests.error_code($$select public.set_min_app_version('1.2')$$), 'UNGUELTIGE_EINGABE', 'Nur mit drei Zahlen');
select is(tests.error_code($$select public.set_min_app_version('v1.2.0')$$), 'UNGUELTIGE_EINGABE', 'Ohne Buchstaben');

select tests.authenticate_as_anon();
select is((select min_app_version from public.get_settings()), '1.2.0', 'Die App liest sie ohne Login');
select throws_ok($$select public.set_min_app_version('9.0.0')$$, '42501', null, 'Ohne Login nicht änderbar');

select tests.authenticate_as(tests.id('mia'));
select is(tests.error_code($$select public.set_min_app_version('9.0.0')$$), 'KEIN_ZUGRIFF', 'Nutzer dürfen nicht');

select tests.authenticate_as(tests.id('admin'));
select is(public.set_min_app_version(''), null, 'Leer nimmt sie wieder heraus');
select tests.clear_authentication();
select is((select min_app_version from public.settings), null, 'Keine Mindestversion mehr');

select * from finish();
