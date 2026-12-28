-- ============================================================================
-- Mindestversion der App
--
-- Ist eine App-Version zu alt, um noch mit der Datenbank zurechtzukommen, zeigt
-- die App „Bitte aktualisieren“ statt Fehlern. Die App liest den Wert mit den
-- übrigen Einstellungen (get_settings). Leer heißt: Jede Version ist in Ordnung.
-- ============================================================================
alter table public.settings
  add column min_app_version text check (min_app_version ~ '^\d{1,4}\.\d{1,4}\.\d{1,4}$');
comment on column public.settings.min_app_version is
  'Älteste App-Version, die noch läuft, z. B. 1.2.0. null = jede. Ändern nur per set_min_app_version (Admin).';

create function public.set_min_app_version(p_version text default null)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_admin uuid := private.require_admin();
  v_version text := nullif(btrim(p_version), '');
begin
  if v_version !~ '^\d{1,4}\.\d{1,4}\.\d{1,4}$' then
    perform private.raise_error('UNGUELTIGE_EINGABE', 'Bitte eine Version wie 1.2.0 angeben.');
  end if;
  update public.settings s set min_app_version = v_version, updated_by = v_admin where s.id;
  return v_version;
end;
$$;
comment on function public.set_min_app_version is
  'Nur Admin: Mindestversion der App setzen (null oder leer = keine). Erst eintragen, wenn es die Version in beiden Stores gibt.';

revoke all on function public.set_min_app_version(text) from public;
grant execute on function public.set_min_app_version(text) to authenticated;
