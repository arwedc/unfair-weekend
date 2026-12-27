-- ============================================================================
-- Zweiter Faktor für Admins
--
-- Ein Admin sieht alle Konten und kann sperren, löschen und Mails verschicken.
-- Ein gestohlenes Passwort allein soll dafür nicht reichen.
--
-- Die Prüfung sitzt in private.is_admin(), also hinter jeder Admin-Funktion und
-- jeder Policy. Als Admin zählt nur noch, wer sich mit dem zweiten Faktor
-- angemeldet hat, sobald
--   - das Konto einen eingerichtet hat oder
--   - er für alle Admins Pflicht ist (set_admin_mfa_required).
-- Solange beides nicht der Fall ist, ändert sich nichts.
--
-- Das Einrichten selbst macht Supabase Auth (TOTP, auth.mfa_factors). Ob eine
-- Anmeldung den zweiten Faktor hatte, steht im Token (aal2).
-- ============================================================================

-- Nicht in public.settings: Die darf jeder lesen, und ob ein zweiter Faktor
-- Pflicht ist, geht niemanden etwas an.
create table private.admin_security (
  id boolean primary key default true check (id),
  mfa_required boolean not null default false,
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users (id) on delete set null
);
comment on table private.admin_security is 'Eine Zeile: Ist der zweite Faktor für alle Admins Pflicht?';
alter table private.admin_security enable row level security;
insert into private.admin_security default values;
create index admin_security_updated_by_idx on private.admin_security (updated_by);

create function private.has_admin_role()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (select p.role = 'admin' from public.profiles p where p.id = (select auth.uid())),
    false
  );
$$;
comment on function private.has_admin_role() is
  'Ist das Konto ein Admin, egal wie es angemeldet ist? Für Rechte immer private.is_admin() nehmen.';

create function private.second_factor_missing()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((select auth.jwt()) ->> 'aal', 'aal1') <> 'aal2'
    and (
      (select s.mfa_required from private.admin_security s where s.id)
      or exists (
        select 1 from auth.mfa_factors f where f.user_id = (select auth.uid()) and f.status = 'verified'
      )
    );
$$;
comment on function private.second_factor_missing() is
  'Fehlt dieser Anmeldung ein zweiter Faktor, den sie bräuchte (eingerichtet oder Pflicht)?';

create or replace function private.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select private.has_admin_role() and not private.second_factor_missing();
$$;
comment on function private.is_admin() is
  'Admin und, falls nötig, mit dem zweiten Faktor angemeldet. Grundlage aller Admin-Rechte.';

create or replace function private.require_admin()
returns uuid
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_uid uuid := private.require_user();
begin
  if not private.has_admin_role() then
    perform private.raise_error('KEIN_ZUGRIFF', 'Nur für Admins.');
  end if;
  if private.second_factor_missing() then
    perform private.raise_error('ZWEITER_FAKTOR_NOETIG', 'Bitte bestätige die Anmeldung mit dem Code aus deiner Authenticator-App.');
  end if;
  return v_uid;
end;
$$;

-- Wohin mit einem Admin nach dem Login? Muss deshalb auch ohne zweiten Faktor gehen.
create function public.get_admin_access()
returns table (access text, mfa_required boolean)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform private.require_user();
  if not private.has_admin_role() then
    perform private.raise_error('KEIN_ZUGRIFF', 'Nur für Admins.');
  end if;
  return query
  select
    case
      when not private.second_factor_missing() then 'offen'
      when exists (
        select 1 from auth.mfa_factors f where f.user_id = (select auth.uid()) and f.status = 'verified'
      ) then 'code'
      else 'einrichten'
    end,
    s.mfa_required
  from private.admin_security s
  where s.id;
end;
$$;
comment on function public.get_admin_access is
  'Für Admin-Konten: offen = Zugang da, code = zweiten Faktor eingeben, einrichten = Pflicht, aber noch keiner eingerichtet. Dazu, ob er für alle Pflicht ist.';

create function public.set_admin_mfa_required(p_required boolean)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_admin uuid := private.require_admin();
begin
  if p_required is null then
    perform private.raise_error('UNGUELTIGE_EINGABE', 'Bitte angeben, ob der zweite Faktor Pflicht ist.');
  end if;
  -- Wer ihn zur Pflicht macht, muss ihn selbst benutzt haben. Sonst sperrt sich das Team aus.
  if p_required and coalesce(auth.jwt() ->> 'aal', 'aal1') <> 'aal2' then
    perform private.raise_error('ZWEITER_FAKTOR_NOETIG', 'Richte zuerst selbst einen zweiten Faktor ein.');
  end if;
  update private.admin_security s set mfa_required = p_required, updated_at = now(), updated_by = v_admin where s.id;
  return p_required;
end;
$$;
comment on function public.set_admin_mfa_required is
  'Nur Admin: zweiten Faktor für alle Admins zur Pflicht machen. Einschalten kann das nur, wer selbst damit angemeldet ist.';

revoke all on table private.admin_security from public, anon, authenticated;
revoke all on function private.has_admin_role() from public, anon, authenticated;
revoke all on function private.second_factor_missing() from public, anon, authenticated;
revoke all on function public.get_admin_access() from public;
revoke all on function public.set_admin_mfa_required(boolean) from public;
grant execute on function public.get_admin_access() to authenticated;
grant execute on function public.set_admin_mfa_required(boolean) to authenticated;
