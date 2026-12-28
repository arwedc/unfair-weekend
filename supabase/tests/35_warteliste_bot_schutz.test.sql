-- Bot-Schutz der Warteliste: Schalter, geprüfter Weg nur für service_role, Begrenzung je Anschluss
select no_plan();
select tests.set_id('admin', tests.create_admin());
select tests.set_id('mia', tests.create_nutzer('Mia'));
delete from public.waitlist_entries;
delete from private.waitlist_attempts;
update private.waitlist_state set last_number = 0;
update public.settings set emails_enabled = false, waitlist_captcha = false;

select tests.authenticate_as_anon();
select is((select number from public.join_waitlist('eins@autotest.example', 'muenster', '00a1b2')), 1, 'Schutz aus: Anstellen wie bisher');
select throws_ok(
  $$ select public.join_waitlist_checked('x@autotest.example', 'muenster', '00a1b2') $$, '42501', null,
  'Den geprüften Weg kann ein Besucher nicht selbst aufrufen'
);
select throws_ok('select public.set_waitlist_captcha(true)', '42501', null, 'Schalten kann ein Besucher nicht');
select tests.authenticate_as(tests.id('mia'));
select throws_ok(
  $$ select public.join_waitlist_checked('x@autotest.example', 'muenster', '00a1b2') $$, '42501', null,
  'Ein angemeldeter Nutzer auch nicht'
);
select is(tests.error_code('select public.set_waitlist_captcha(true)'), 'KEIN_ZUGRIFF', 'Schalten darf nur der Admin');

select tests.authenticate_as(tests.id('admin'));
select is(public.set_waitlist_captcha(true), true, 'Admin schaltet den Schutz ein');
select is(tests.error_code('select public.set_waitlist_captcha(null)'), 'UNGUELTIGE_EINGABE', 'Ohne Angabe Fehler');

select tests.authenticate_as_anon();
select is(
  tests.error_code($$ select public.join_waitlist('zwei@autotest.example', 'muenster', '00a1b2') $$), 'BOT_SCHUTZ',
  'Schutz an: direkt an der Prüfung vorbei geht nicht mehr'
);
select is((select waitlist_captcha from public.get_settings()), true, 'Die Website kann den Stand lesen');

select tests.clear_authentication();
set local role service_role;
select results_eq(
  $$ select already_waiting, number, ahead, token is not null
     from public.join_waitlist_checked('Zwei@Autotest.example', 'koeln', '00a1b2', 'en', 1, '203.0.113.9') $$,
  $$ values (false, 2, 1, true) $$, 'Nach der Prüfung klappt es'
);
reset role;
select results_eq(
  $$ select email, city::text, locale, invited_by from public.waitlist_entries where number = 2 $$,
  $$ values ('zwei@autotest.example', 'koeln', 'en', 1) $$, 'Gespeichert wie auf dem direkten Weg'
);

-- Gezählt wird der Anschluss des Besuchers, nicht der der Edge Function
do $$
begin
  for i in 1..39 loop
    perform public.join_waitlist_checked('zwei@autotest.example', 'koeln', '00a1b2', p_ip => '203.0.113.9');
  end loop;
end;
$$;
select is(
  tests.error_code($$ select public.join_waitlist_checked('drei@autotest.example', 'koeln', '00a1b2', p_ip => '203.0.113.9') $$),
  'ZU_VIELE_VERSUCHE', 'Nach 40 Versuchen von einem Anschluss ist Pause'
);
select lives_ok(
  $$ select public.join_waitlist_checked('drei@autotest.example', 'koeln', '00a1b2', p_ip => '203.0.113.10') $$,
  'Andere Anschlüsse sind nicht betroffen'
);

select is(private.normalize_network(' 203.0.113.8 '), '203.0.113.8', 'IPv4: die Adresse');
select is(private.normalize_network('2001:db8:1:2:3:4:5:6'), '2001:db8:1:2::', 'IPv6: das /64-Netz');
select is(private.normalize_network('kaputt'), 'unbekannt', 'Unlesbar');
select is(private.normalize_network(null), 'unbekannt', 'Ohne Adresse');

select * from finish();
