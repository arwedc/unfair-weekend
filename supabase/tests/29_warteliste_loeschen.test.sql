-- run_cleanup löscht die Warteliste drei Monate nach dem Start, vorher nie
select no_plan();

delete from public.waitlist_entries;
insert into public.waitlist_entries (number, email, city, figure, invited_by) values
  (900001, 'a@autotest.example', 'muenster', '00a1b2', null),
  (900002, 'b@autotest.example', 'koeln', '00a1b2', 900001);

update public.settings set launch_at = null;
select is(private.run_cleanup() ->> 'waitlist_entries', '0', 'ohne Startdatum bleibt alles');

update public.settings set launch_at = now() + interval '1 day';
select is(private.run_cleanup() ->> 'waitlist_entries', '0', 'vor dem Start bleibt alles');

update public.settings set launch_at = now() - interval '3 months' + interval '1 hour';
select is(private.run_cleanup() ->> 'waitlist_entries', '0', 'kurz vor Ablauf auch');

update public.settings set launch_at = now() - interval '3 months' - interval '1 hour';
select is(private.run_cleanup() ->> 'waitlist_entries', '2', 'danach ist die Liste leer');

select * from finish();
