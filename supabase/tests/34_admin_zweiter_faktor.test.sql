-- Zweiter Faktor für Admins: gilt für RPCs und Policies, Pflicht nur mit eigenem Faktor
select no_plan();
update private.admin_security set mfa_required = false;

select tests.set_id('admin', tests.create_admin());
select tests.set_id('kollege', tests.create_admin());
select tests.set_id('mia', tests.create_nutzer('Mia'));

-- Mit zweitem Faktor angemeldet
create function tests.authenticate_aal2(p_user_id uuid)
returns void language plpgsql as $$
begin
  perform tests.authenticate_as(p_user_id);
  perform set_config('request.jwt.claims',
    json_build_object('sub', p_user_id, 'role', 'authenticated', 'aal', 'aal2')::text, true);
end;
$$;
grant execute on function tests.authenticate_aal2(uuid) to authenticated;
create function tests.faktor(p_user_id uuid, p_status auth.factor_status)
returns void language sql as $$
  insert into auth.mfa_factors (id, user_id, friendly_name, factor_type, status, created_at, updated_at, secret)
  values (gen_random_uuid(), p_user_id, 'TEST ' || gen_random_uuid(), 'totp', p_status, now(), now(), 'TEST');
$$;
-- Sieht ein fremdes Profil: geht nur über die Admin-Policy
create function tests.sieht_mia()
returns boolean language sql as $$ select exists (select 1 from public.profiles where id = tests.id('mia')) $$;
grant execute on function tests.sieht_mia() to authenticated;

-- ---------------------------------------------------------------------------
-- Ohne Faktor und ohne Pflicht: wie bisher
-- ---------------------------------------------------------------------------
select tests.authenticate_as(tests.id('admin'));
select results_eq('select access, mfa_required from public.get_admin_access()', $$values ('offen', false)$$, 'Kein Faktor, keine Pflicht: Zugang offen');
select ok(tests.sieht_mia(), 'Policies lassen den Admin durch');
select is(
  tests.error_code('select public.set_admin_mfa_required(true)'), 'ZWEITER_FAKTOR_NOETIG',
  'Zur Pflicht macht ihn nur, wer ihn selbst benutzt'
);

-- ---------------------------------------------------------------------------
-- Angefangen, aber nicht bestätigt: sperrt niemanden aus
-- ---------------------------------------------------------------------------
select tests.clear_authentication();
select tests.faktor(tests.id('admin'), 'unverified');
select tests.authenticate_as(tests.id('admin'));
select is((select access from public.get_admin_access()), 'offen', 'Unbestätigter Faktor zählt nicht');

-- ---------------------------------------------------------------------------
-- Eingerichtet: das Passwort allein reicht nicht mehr
-- ---------------------------------------------------------------------------
select tests.clear_authentication();
select tests.faktor(tests.id('admin'), 'verified');
select tests.authenticate_as(tests.id('admin'));
select is((select access from public.get_admin_access()), 'code', 'Nur Passwort: Code fehlt');
select is(tests.error_code('select public.get_admin_metrics()'), 'ZWEITER_FAKTOR_NOETIG', 'Admin-RPC verlangt den Code');
select ok(not tests.sieht_mia(), 'Policies behandeln ihn bis dahin wie jedes andere Konto');
select ok(exists (select 1 from public.profiles where id = tests.id('admin')), 'Das eigene Profil bleibt lesbar');

select tests.authenticate_aal2(tests.id('admin'));
select is((select access from public.get_admin_access()), 'offen', 'Mit Code: Zugang offen');
select ok(tests.sieht_mia(), 'Mit Code gelten die Admin-Rechte wieder');
select lives_ok('select public.get_admin_metrics()', 'Mit Code gehen die Admin-RPCs');

select tests.authenticate_as(tests.id('kollege'));
select is((select access from public.get_admin_access()), 'offen', 'Andere Admins sind davon nicht betroffen');

-- ---------------------------------------------------------------------------
-- Pflicht für alle
-- ---------------------------------------------------------------------------
select tests.authenticate_aal2(tests.id('admin'));
select is(public.set_admin_mfa_required(true), true, 'Pflicht eingeschaltet');
select tests.authenticate_as(tests.id('kollege'));
select results_eq('select access, mfa_required from public.get_admin_access()', $$values ('einrichten', true)$$, 'Kollege muss einen einrichten');
select is(tests.error_code('select public.get_admin_metrics()'), 'ZWEITER_FAKTOR_NOETIG', 'Bis dahin kein Zugriff');
select ok(not tests.sieht_mia(), 'Auch nicht über die Tabellen');
select is(tests.error_code('select public.set_admin_mfa_required(false)'), 'ZWEITER_FAKTOR_NOETIG', 'Ausschalten geht ohne Code auch nicht');

select tests.authenticate_aal2(tests.id('admin'));
select is(tests.error_code('select public.set_admin_mfa_required(null)'), 'UNGUELTIGE_EINGABE', 'Ohne Angabe Fehler');
select is(public.set_admin_mfa_required(false), false, 'Mit Code wieder ausschaltbar');

-- ---------------------------------------------------------------------------
-- Andere Konten
-- ---------------------------------------------------------------------------
select tests.authenticate_aal2(tests.id('mia'));
select is(tests.error_code('select public.get_admin_access()'), 'KEIN_ZUGRIFF', 'Ein zweiter Faktor macht niemanden zum Admin');
select is(tests.error_code('select public.get_admin_metrics()'), 'KEIN_ZUGRIFF', 'Nutzer bleiben draußen');
select tests.authenticate_as_anon();
select throws_ok('select public.get_admin_access()', '42501', null, 'Ohne Login gar nichts');
select tests.clear_authentication();

-- Kein Admin-Recht läuft an private.is_admin() vorbei
select is_empty(
  $$ select p.oid::regprocedure::text from pg_proc p
     where p.pronamespace in ('public'::regnamespace, 'private'::regnamespace)
       and p.prosrc like '%has_admin_role()%'
       and p.oid::regprocedure::text not in ('private.is_admin()', 'private.require_admin()', 'get_admin_access()') $$,
  'has_admin_role() nutzen nur die drei Stellen, die den zweiten Faktor selbst prüfen'
);
select ok(
  not has_table_privilege('authenticated', 'private.admin_security', 'select')
  and not has_function_privilege('authenticated', 'private.second_factor_missing()', 'execute'),
  'Nutzer kommen an die Einstellung nicht heran'
);

select * from finish();
