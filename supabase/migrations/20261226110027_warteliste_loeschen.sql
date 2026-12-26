-- ============================================================================
-- Warteliste: drei Monate nach dem Start löschen
--
-- So steht es in der Datenschutzerklärung. Maßgeblich ist settings.launch_at.
-- Sonst ist run_cleanup unverändert.
-- ============================================================================
create or replace function private.run_cleanup()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_cron integer;
  v_outbox integer;
  v_emails integer;
  v_views integer;
  v_attempts integer;
  v_waitlist integer;
begin
  delete from cron.job_run_details d where d.end_time < now() - interval '7 days';
  get diagnostics v_cron = row_count;

  -- Erledigte Benachrichtigungen. Doppelte entstehen dadurch nicht: Erinnerungen
  -- gibt es nur vor dem Termin, Absagen und neue Angebote nur im Moment selbst.
  delete from public.notification_outbox o
  where o.status in ('sent', 'failed') and o.created_at < now() - interval '30 days';
  get diagnostics v_outbox = row_count;

  delete from public.email_outbox o
  where o.status in ('sent', 'failed') and o.created_at < now() - interval '30 days';
  get diagnostics v_emails = row_count;

  -- Wer hat sich was angesehen? Nach 90 Tagen zählt nur noch die Zahl.
  update public.events e set user_id = null
  where e.type = 'angebot_angesehen'
    and e.user_id is not null
    and e.created_at < now() - interval '90 days';
  get diagnostics v_views = row_count;

  delete from private.waitlist_attempts a where a.window_start < now() - interval '1 day';
  get diagnostics v_attempts = row_count;

  -- Ohne Startdatum ist die Bedingung null, dann bleibt alles stehen
  delete from public.waitlist_entries w
  where (select s.launch_at from public.settings s where s.id) < now() - interval '3 months';
  get diagnostics v_waitlist = row_count;

  return jsonb_build_object(
    'cron_runs', v_cron,
    'notifications', v_outbox,
    'emails', v_emails,
    'views_anonymized', v_views,
    'waitlist_attempts', v_attempts,
    'waitlist_entries', v_waitlist
  );
end;
$$;

comment on function private.run_cleanup() is
  'pg_cron, nachts: löscht Cron-Protokoll älter als 7 Tage, erledigte Benachrichtigungen und E-Mails älter als 30 Tage und Prüfsummen der Warteliste älter als 1 Tag, anonymisiert Angebotsaufrufe älter als 90 Tage. Drei Monate nach settings.launch_at wird die ganze Warteliste gelöscht.';
