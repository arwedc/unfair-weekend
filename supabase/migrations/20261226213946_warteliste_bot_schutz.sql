-- ============================================================================
-- Bot-Schutz für die Warteliste
--
-- Das Formular schickt an jede eingetippte Adresse eine Mail. Ohne Schutz kann
-- ein Skript damit fremde Postfächer füllen und unseren Ruf als Absender ruinieren.
--
-- Mit Schutz läuft das Anstellen über die Edge Function join-waitlist. Sie prüft
-- bei Cloudflare, ob ein Mensch davorsitzt, und ruft dann join_waitlist_checked
-- auf. Damit niemand daran vorbei direkt die Datenbank aufruft, lehnt
-- join_waitlist ab, sobald der Schalter an ist (set_waitlist_captcha).
-- Aus ist alles wie bisher.
-- ============================================================================
alter table public.settings add column waitlist_captcha boolean not null default false;
comment on column public.settings.waitlist_captcha is
  'Anstellen nur mit geprüftem Bot-Schutz (Edge Function join-waitlist). Ändern nur per set_waitlist_captcha (Admin).';

create function private.normalize_network(p_ip text)
returns text
language plpgsql
immutable
set search_path = ''
as $$
declare
  v_ip inet;
begin
  -- Erst hier, sonst greift der Fehlerfall unten nicht
  v_ip := btrim(p_ip)::inet;
  return coalesce(
    host(network(set_masklen(v_ip, case when family(v_ip) = 6 then 64 else 32 end))),
    'unbekannt'
  );
exception when others then
  return 'unbekannt';
end;
$$;
comment on function private.normalize_network(text) is
  'Internetanschluss zu einer IP-Adresse: bei IPv4 die Adresse, bei IPv6 das /64-Netz, sonst „unbekannt“.';

create function private.join_waitlist(
  p_email text,
  p_city public.waitlist_city,
  p_figure text,
  p_locale text,
  p_invited_by integer,
  p_network text
)
returns table (already_waiting boolean, token uuid, number integer, ahead integer, mail_sent boolean)
language plpgsql
set search_path = ''
as $$
#variable_conflict use_column
declare
  v_email text := lower(btrim(coalesce(p_email, '')));
  v_entry public.waitlist_entries;
begin
  if char_length(v_email) > 254 or v_email !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]{2,}$' then
    perform private.raise_error('UNGUELTIGE_EINGABE', 'Bitte gib eine gültige E-Mail-Adresse an.');
  end if;
  if p_city is null then
    perform private.raise_error('UNGUELTIGE_EINGABE', 'Bitte wähle deine Stadt.');
  end if;

  if private.count_waitlist_attempt(p_network, interval '10 minutes') > 40 then
    perform private.raise_error(
      'ZU_VIELE_VERSUCHE',
      'Hier haben sich gerade sehr viele angestellt. Bitte versuche es in ein paar Minuten noch einmal.'
    );
  end if;

  -- Ab hier zieht nur eine Person gleichzeitig
  perform 1 from private.waitlist_state s where s.id for update;

  -- Kein Fehler, sonst würde der Versuch oben nicht mitzählen. Nummer und Token
  -- bleiben geheim: Die Adresse könnte auch jemand anders eingetippt haben. Ist
  -- sie noch nicht bestätigt, geht die Mail mit dem Link zum Platz noch einmal raus.
  select * into v_entry from public.waitlist_entries e where e.email = v_email;
  if found then
    return query
    select true, null::uuid, null::integer, null::integer,
      private.queue_waitlist_confirmation(v_entry.number, p_strict => false);
    return;
  end if;

  update private.waitlist_state s set last_number = s.last_number + 1 where s.id;

  insert into public.waitlist_entries (number, email, city, figure, locale, invited_by)
  select
    s.last_number, v_email, p_city, p_figure, coalesce(p_locale, 'de'),
    (select e.number from public.waitlist_entries e where e.number = p_invited_by)
  from private.waitlist_state s
  where s.id
  returning * into v_entry;

  return query
  select false, v_entry.token, v_entry.number,
    (select count(*)::integer from public.waitlist_entries e where e.number < v_entry.number),
    private.queue_waitlist_confirmation(v_entry.number);
end;
$$;
comment on function private.join_waitlist(text, public.waitlist_city, text, text, integer, text) is
  'Anstellen, gemeinsam für join_waitlist und join_waitlist_checked. Höchstens 40 Versuche in 10 Minuten je Internetanschluss.';

create or replace function public.join_waitlist(
  p_email text,
  p_city public.waitlist_city,
  p_figure text,
  p_locale text default 'de',
  p_invited_by integer default null
)
returns table (already_waiting boolean, token uuid, number integer, ahead integer, mail_sent boolean)
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select s.waitlist_captcha from public.settings s where s.id) then
    perform private.raise_error('BOT_SCHUTZ', 'Die Sicherheitsprüfung hat nicht geklappt. Bitte versuche es noch einmal.');
  end if;
  return query
  select * from private.join_waitlist(p_email, p_city, p_figure, p_locale, p_invited_by, private.client_network());
end;
$$;
comment on function public.join_waitlist is
  'Auf die Warteliste setzen. Liefert Token (Schlüssel zum eigenen Platz), Nummer, wie viele davor stehen und ob eine Bestätigungsmail unterwegs ist (mail_sent). Steht die Adresse schon drauf, nur already_waiting und mail_sent. Höchstens 40 Versuche in 10 Minuten je Internetanschluss und drei Mails pro Adresse und Tag. Mit eingeschaltetem Bot-Schutz geht es nur über die Edge Function join-waitlist (sonst BOT_SCHUTZ).';

create function public.join_waitlist_checked(
  p_email text,
  p_city public.waitlist_city,
  p_figure text,
  p_locale text default 'de',
  p_invited_by integer default null,
  p_ip text default null
)
returns table (already_waiting boolean, token uuid, number integer, ahead integer, mail_sent boolean)
language sql
security definer
set search_path = ''
as $$
  select * from private.join_waitlist(
    p_email, p_city, p_figure, p_locale, p_invited_by, private.normalize_network(p_ip)
  );
$$;
comment on function public.join_waitlist_checked is
  'Wie join_waitlist, aber nach bestandener Prüfung bei Cloudflare. Nur service_role (Edge Function join-waitlist). p_ip ist die Adresse des Besuchers, gespeichert wird sie nicht.';

create function public.set_waitlist_captcha(p_enabled boolean)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_admin uuid := private.require_admin();
begin
  if p_enabled is null then
    perform private.raise_error('UNGUELTIGE_EINGABE', 'Bitte angeben, ob der Bot-Schutz an sein soll.');
  end if;
  update public.settings s set waitlist_captcha = p_enabled, updated_by = v_admin where s.id;
  return p_enabled;
end;
$$;
comment on function public.set_waitlist_captcha is
  'Nur Admin: Bot-Schutz der Warteliste zur Pflicht machen. Erst einschalten, wenn die Website über join-waitlist anstellt (docs/BOT-SCHUTZ.md).';

-- Gezählt wird jetzt in private.join_waitlist
drop function private.limit_waitlist_attempts();

revoke all on function private.normalize_network(text) from public, anon, authenticated;
revoke all on function private.join_waitlist(text, public.waitlist_city, text, text, integer, text) from public, anon, authenticated;
revoke all on function public.join_waitlist_checked(text, public.waitlist_city, text, text, integer, text) from public, anon, authenticated;
grant execute on function public.join_waitlist_checked(text, public.waitlist_city, text, text, integer, text) to service_role;
revoke all on function public.set_waitlist_captcha(boolean) from public;
grant execute on function public.set_waitlist_captcha(boolean) to authenticated;
