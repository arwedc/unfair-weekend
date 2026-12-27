-- Push am Abend vorher: Termin morgen (mit Stornofrist) und Code, der morgen abläuft
select no_plan();

create function pg_temp.um(p_time time, p_days integer default 0)
returns timestamptz language sql stable as $$
  select ((now() at time zone 'Europe/Berlin')::date + 10 + p_days + p_time) at time zone 'Europe/Berlin';
$$;
update public.settings set cancel_deadline_hours = 3, reminder_hours_before = 2;

select tests.set_id('loc', tests.create_location('approved'));
select tests.set_id('mia', tests.create_nutzer('Mia'));
select tests.set_id('stumm', tests.create_nutzer('Stumm'));
insert into public.push_tokens (user_id, token, platform, bookings) values
  (tests.id('mia'), 'ExponentPushToken[test-mia]', 'ios', true),
  (tests.id('stumm'), 'ExponentPushToken[test-stumm]', 'ios', false);

create function pg_temp.code(
  p_key text, p_type public.offer_type, p_start timestamptz, p_end timestamptz, p_user text default 'mia',
  p_claimed timestamptz default null, p_status public.voucher_status default 'aktiv'
)
returns void language plpgsql as $$
begin
  perform tests.set_id(p_key, tests.create_voucher(
    tests.create_offer(tests.id('loc'), p_type, p_start, p_end), tests.id(p_user), 1, p_status
  ));
  update public.vouchers set claimed_at = coalesce(p_claimed, pg_temp.um('12:00', -1)) where id = tests.id(p_key);
end;
$$;

select pg_temp.code('termin_morgen', 'einzeltermin', pg_temp.um('19:00', 1), pg_temp.um('21:00', 1));
select pg_temp.code('termin_frueh', 'einzeltermin', pg_temp.um('00:00', 1), pg_temp.um('02:00', 1));
select pg_temp.code('termin_heute', 'einzeltermin', pg_temp.um('23:00'), pg_temp.um('23:59'));
select pg_temp.code('termin_uebermorgen', 'einzeltermin', pg_temp.um('00:00', 2), pg_temp.um('02:00', 2));
select pg_temp.code('termin_heute_geholt', 'einzeltermin', pg_temp.um('19:00', 1), pg_temp.um('21:00', 1), p_claimed => pg_temp.um('08:00'));
select pg_temp.code('termin_storniert', 'einzeltermin', pg_temp.um('19:00', 1), pg_temp.um('21:00', 1), p_status => 'storniert');
select pg_temp.code('termin_stumm', 'einzeltermin', pg_temp.um('19:00', 1), pg_temp.um('21:00', 1), 'stumm');
select pg_temp.code('frist_morgen', 'zeitraum', pg_temp.um('10:00', -5), pg_temp.um('18:00', 1));
select pg_temp.code('frist_mitternacht', 'zeitraum', pg_temp.um('10:00', -5), pg_temp.um('00:00', 2));
select pg_temp.code('frist_heute', 'zeitraum', pg_temp.um('10:00', -5), pg_temp.um('00:00', 1));
select pg_temp.code('frist_spaeter', 'zeitraum', pg_temp.um('10:00', -5), pg_temp.um('00:01', 2));
select pg_temp.code('frist_eingeloest', 'zeitraum', pg_temp.um('10:00', -5), pg_temp.um('18:00', 1), p_status => 'eingeloest');

create temp view post as
select i.k, o.type, o.payload from public.notification_outbox o join tests.ids i on i.v = o.voucher_id;

select private.enqueue_evening_reminders(pg_temp.um('17:59'));
select private.enqueue_evening_reminders(pg_temp.um('21:00'));
select is((select count(*)::int from post), 0, 'Nur zwischen 18 und 21 Uhr');

select private.enqueue_evening_reminders(pg_temp.um('18:00'));
select is(
  (select jsonb_object_agg(k, type) from post),
  '{"termin_morgen": "erinnerung_vortag", "termin_frueh": "erinnerung_vortag",
    "frist_morgen": "code_laeuft_ab", "frist_mitternacht": "code_laeuft_ab"}'::jsonb,
  'Termine morgen und Codes mit letztem Tag morgen; nicht heute geholte, stornierte, eingelöste oder stumme'
);
select is(
  (select (payload ->> 'cancel_until')::timestamptz from post where k = 'termin_morgen'), pg_temp.um('16:00', 1),
  'Stornofrist: drei Stunden vor Beginn'
);
select is((select payload -> 'cancel_until' from post where k = 'frist_morgen'), 'null'::jsonb, 'Zeitraum: keine Stornofrist');
select private.enqueue_evening_reminders(pg_temp.um('18:05'));
select is((select count(*)::int from post), 4, 'Jede nur einmal');

-- Lange Vorlaufzeit der normalen Erinnerung: die am Vorabend entfällt
delete from public.notification_outbox where voucher_id in (select v from tests.ids);
update public.settings set reminder_hours_before = 24;
select private.enqueue_evening_reminders(pg_temp.um('18:00'));
select is(
  (select array_agg(k order by k) from post), array['frist_mitternacht', 'frist_morgen'],
  'Ab zwölf Stunden Vorlauf kommt nur noch der Hinweis auf ablaufende Codes'
);

select is(
  (select count(*)::int from cron.job where jobname = 'unfair-evening-reminders' and schedule = '*/5 * * * *'), 1,
  'Cron-Job für den Abend vorher'
);
select ok(
  not has_function_privilege('authenticated', 'private.enqueue_evening_reminders(timestamptz)', 'execute'),
  'Nutzer können die Erinnerungen nicht auslösen'
);

select * from finish();
