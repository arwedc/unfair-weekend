-- ============================================================================
-- Kundensupport, Teil 2: Gespräche, KI-Antworten und das Postfach fürs Team
--
-- Ein Gast stellt in der App eine Frage. Entweder antwortet der KI-Assistent
-- (Edge Function support-chat), oder das Gespräch geht ans Team und liegt im
-- Postfach des Admin-Bereichs. Ab da schweigt die KI.
--
-- Diese Grenzen sitzen hier und nicht in der Function:
--   - Ohne Zustimmung keine KI (private.support_consents).
--   - Was die KI erfährt, stellt private.support_context() zusammen. Das ist
--     eine Positivliste: keine Codes, keine Namen, keine E-Mail, keine IDs.
--   - Höchstzahl der KI-Antworten in 24 Stunden, pro Person und insgesamt.
--
-- Die KI ist ausgeschaltet, bis alles eingerichtet ist (docs/SUPPORT.md). Das
-- Postfach funktioniert auch ohne sie.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Einstellungen
--
-- Nicht in public.settings: Die darf jeder lesen, und wie viele KI-Antworten am
-- Tag möglich sind, geht niemanden etwas an.
-- ----------------------------------------------------------------------------
create table private.support_settings (
  id boolean primary key default true check (id),
  ai_enabled boolean not null default false,
  ai_max_per_user integer not null default 20 check (ai_max_per_user between 1 and 200),
  ai_max_total integer not null default 200 check (ai_max_total between 1 and 10000),
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users (id) on delete set null
);
comment on table private.support_settings is
  'Eine Zeile: Ist der KI-Assistent an, und wie oft darf er in 24 Stunden antworten (pro Person, insgesamt)? Ändern nur per set_support_ai (Admin).';
alter table private.support_settings enable row level security;
insert into private.support_settings default values;
create index support_settings_updated_by_idx on private.support_settings (updated_by);

-- ----------------------------------------------------------------------------
-- 2. Gespräche und Nachrichten
--
-- Pro Person läuft höchstens ein Gespräch. Ist es erledigt, beginnt mit der
-- nächsten Frage ein neues.
-- ----------------------------------------------------------------------------
create type public.support_status as enum (
  'offen',        -- die KI antwortet
  'wartet',       -- das Team ist dran
  'beantwortet',  -- das Team hat geantwortet, der Gast kann nachfragen
  'erledigt'
);
create type public.support_author as enum ('gast', 'ki', 'team');

create table public.support_conversations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  status public.support_status not null default 'offen',
  locale text not null default 'de' check (locale in ('de', 'en')),
  ai_allowed boolean not null default false,
  waiting_since timestamptz,
  handed_over_at timestamptz,
  guest_read_at timestamptz,
  last_activity_at timestamptz not null default clock_timestamp(),
  created_at timestamptz not null default now(),
  constraint support_conversations_waiting_check check ((status = 'wartet') = (waiting_since is not null))
);
comment on table public.support_conversations is
  'Gespräche zwischen Gast, KI-Assistent und Team. Der Gast liest seine eigenen, der Admin alle. Geschrieben wird nur über RPCs.';
comment on column public.support_conversations.locale is 'Sprache, in der der Gast die App zuletzt benutzt hat.';
comment on column public.support_conversations.ai_allowed is
  'Darf die KI dieses Gespräch lesen? Nur wenn der Gast sie hier selbst gefragt hat. Wer direkt ans Team schreibt, bleibt ohne KI.';
comment on column public.support_conversations.waiting_since is 'Seit wann das Team dran ist. Nur bei status = wartet gesetzt.';
comment on column public.support_conversations.handed_over_at is 'Zum ersten Mal beim Team. null = reines KI-Gespräch, wird früher gelöscht.';
comment on column public.support_conversations.guest_read_at is 'Bis zu dieser Zeit hat der Gast die Antworten des Teams gesehen.';

create unique index support_conversations_one_open_idx on public.support_conversations (user_id)
  where status <> 'erledigt';
create index support_conversations_user_id_idx on public.support_conversations (user_id, last_activity_at desc);
create index support_conversations_waiting_idx on public.support_conversations (waiting_since) where status = 'wartet';
create index support_conversations_activity_idx on public.support_conversations (last_activity_at desc);

create table public.support_messages (
  -- beim Gast vom Gerät vergeben: Ein zweiter Versuch legt keine zweite Nachricht an
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.support_conversations (id) on delete cascade,
  author public.support_author not null,
  body text not null check (char_length(body) between 1 and 4000),
  -- clock_timestamp statt now: bestimmt die Reihenfolge
  created_at timestamptz not null default clock_timestamp(),
  -- nur KI: beantwortete Frage, höchstens eine Antwort pro Frage
  reply_to uuid unique references public.support_messages (id) on delete cascade,
  buttons jsonb not null default '[]'::jsonb check (jsonb_typeof(buttons) = 'array'),
  needs_human boolean not null default false,
  topic text check (char_length(topic) between 1 and 40),
  helpful boolean,
  -- nur Team
  team_user_id uuid references auth.users (id) on delete set null,
  constraint support_messages_reply_check check ((author = 'ki') = (reply_to is not null)),
  constraint support_messages_helpful_check check (helpful is null or author = 'ki')
);
comment on table public.support_messages is
  'Nachrichten der Gespräche. Lesen wie bei support_conversations, geschrieben wird nur über RPCs.';
comment on column public.support_messages.buttons is 'Knöpfe unter der Antwort der KI, aus einer festen Liste: [{kind, voucher_id?}].';
comment on column public.support_messages.needs_human is 'Die KI empfiehlt, das Gespräch ans Team zu geben. Das entscheidet der Gast.';
comment on column public.support_messages.topic is 'Thema laut KI, für die Auswertung. Nur für den Admin lesbar.';
comment on column public.support_messages.helpful is 'Hat die Antwort geholfen? null = nicht bewertet.';
comment on column public.support_messages.team_user_id is 'Wer vom Team geschrieben hat. Nur für den Admin lesbar.';

create index support_messages_conversation_idx on public.support_messages (conversation_id, created_at);
create index support_messages_team_user_idx on public.support_messages (team_user_id);

alter table public.support_conversations enable row level security;
alter table public.support_messages enable row level security;
revoke all on table public.support_conversations, public.support_messages from anon, authenticated;
grant select on table public.support_conversations to authenticated;
-- Alle Spalten außer topic und team_user_id
grant select (id, conversation_id, author, body, created_at, reply_to, buttons, needs_human, helpful)
  on table public.support_messages to authenticated;

create policy "support_conversations: eigene lesen, Admin alle" on public.support_conversations
  for select to authenticated
  using (user_id = (select auth.uid()) or (select private.is_admin()));

create policy "support_messages: eigene lesen, Admin alle" on public.support_messages
  for select to authenticated
  using (
    conversation_id in (select c.id from public.support_conversations c where c.user_id = (select auth.uid()))
    or (select private.is_admin())
  );

-- ----------------------------------------------------------------------------
-- 3. Zustimmung und Aufrufe der KI
-- ----------------------------------------------------------------------------
create table private.support_consents (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  version text not null check (char_length(version) between 1 and 40),
  accepted_at timestamptz not null default now(),
  revoked_at timestamptz
);
comment on table private.support_consents is
  'Wer dem KI-Assistenten zugestimmt hat, wann und zu welcher Fassung des Textes. Bleibt nach dem Widerruf als Nachweis stehen.';
alter table private.support_consents enable row level security;

-- Ein Aufruf wird vor der Frage an die KI angelegt und danach ergänzt. So zählt
-- er auch dann für die Grenzen, wenn unterwegs etwas abbricht.
create table private.support_ai_calls (
  id bigint generated always as identity primary key,
  kind text not null check (kind in ('antwort', 'entwurf')),
  outcome text not null default 'laeuft'
    check (outcome in ('laeuft', 'beantwortet', 'verworfen', 'abgelehnt', 'fehler')),
  user_id uuid references public.profiles (id) on delete set null,
  conversation_id uuid references public.support_conversations (id) on delete set null,
  message_id uuid references public.support_messages (id) on delete set null,
  model text,
  input_tokens integer not null default 0 check (input_tokens >= 0),
  output_tokens integer not null default 0 check (output_tokens >= 0),
  cache_read_tokens integer not null default 0 check (cache_read_tokens >= 0),
  cache_write_tokens integer not null default 0 check (cache_write_tokens >= 0),
  error text,
  created_at timestamptz not null default now(),
  finished_at timestamptz
);
comment on table private.support_ai_calls is
  'Aufrufe der KI für Grenzen und Kosten, ohne Inhalte. antwort = im Chat, entwurf = Vorschlag fürs Team. Bleibt beim Löschen eines Gesprächs stehen, sonst ließe sich die Grenze so zurücksetzen.';
comment on column private.support_ai_calls.outcome is
  'verworfen = fertig, aber das Team hatte schon übernommen. abgelehnt = die KI wollte nicht antworten.';
create index support_ai_calls_created_idx on private.support_ai_calls (created_at);
create index support_ai_calls_user_idx on private.support_ai_calls (user_id, created_at);
create index support_ai_calls_conversation_idx on private.support_ai_calls (conversation_id);
create index support_ai_calls_message_idx on private.support_ai_calls (message_id);
alter table private.support_ai_calls enable row level security;

-- ----------------------------------------------------------------------------
-- 4. Helfer
-- ----------------------------------------------------------------------------
create function private.require_guest()
returns uuid
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_uid uuid := private.require_user();
begin
  if not exists (select 1 from public.profiles p where p.id = v_uid and p.role = 'nutzer') then
    perform private.raise_error('KEIN_ZUGRIFF', 'Den Chat gibt es nur für Gäste.');
  end if;
  return v_uid;
end;
$$;

create function private.require_support_text(p_text text, p_max integer)
returns text
language plpgsql
stable
set search_path = ''
as $$
declare
  v_text text := btrim(coalesce(p_text, ''), E' \t\r\n');
begin
  if v_text = '' then
    perform private.raise_error('UNGUELTIGE_EINGABE', 'Bitte schreib zuerst eine Nachricht.');
  end if;
  if char_length(v_text) > p_max then
    perform private.raise_error('UNGUELTIGE_EINGABE', format('Die Nachricht darf höchstens %s Zeichen haben.', p_max));
  end if;
  return v_text;
end;
$$;

-- Laufendes Gespräch holen oder anlegen und bis zum Ende der Transaktion
-- sperren. Anfragen derselben Person warten hier aufeinander. Ohne p_locale
-- bleibt die Sprache, wie sie ist.
create function private.open_support_conversation(p_user_id uuid, p_locale text)
returns public.support_conversations
language sql
security definer
set search_path = ''
as $$
  insert into public.support_conversations as c (user_id, locale)
  values (p_user_id, case when p_locale = 'en' then 'en' else 'de' end)
  on conflict (user_id) where status <> 'erledigt'
    do update set locale = case when p_locale in ('de', 'en') then p_locale else c.locale end
  returning c.*;
$$;

-- Verlauf für die KI: nur wer und was, die älteste Nachricht zuerst
create function private.support_history(
  p_conversation_id uuid,
  p_until timestamptz default 'infinity',
  p_limit integer default 12
)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    jsonb_agg(jsonb_build_object('author', recent.author, 'body', recent.body) order by recent.created_at),
    '[]'::jsonb
  )
  from (
    select m.author, m.body, m.created_at
    from public.support_messages m
    where m.conversation_id = p_conversation_id and m.created_at <= p_until
    order by m.created_at desc
    limit p_limit
  ) recent;
$$;

-- Alles, was die KI über eine Person erfährt. context geht unverändert an die
-- KI, booking_ids bleibt in der Function: Sie macht aus „B1“ wieder den Code.
-- Neue Felder nur mit angepasster Zustimmung und Datenschutzerklärung.
create function private.support_context(p_user_id uuid)
returns table (context jsonb, booking_ids jsonb)
language sql
stable
security definer
set search_path = ''
as $$
  with recent as (
    select
      row_number() over (
        order by (v.status = 'aktiv') desc,
          case when v.status = 'aktiv' then o.relevant_at end,
          v.claimed_at desc, v.id
      ) as position,
      v.id, v.status, v.cancel_reason, v.seats,
      o.title, o.address, o.type, o.starts_at, o.ends_at, l.name as location_name,
      -- wie in get_my_vouchers
      case when o.type = 'einzeltermin' then o.starts_at - make_interval(hours => s.cancel_deadline_hours) else o.ends_at end
        as cancel_until
    from public.vouchers v
    join public.offers o on o.id = v.offer_id
    join public.locations l on l.id = o.location_id
    cross join public.settings s
    where v.user_id = p_user_id and s.id
  ),
  booking as (
    select r.*, 'B' || r.position as ref from recent r where r.position <= 10
  )
  select
    jsonb_build_object(
      'now', now(),
      'rules', jsonb_build_object(
        'cancel_deadline_hours', s.cancel_deadline_hours,
        'no_show_limit', s.no_show_limit,
        'block_days', s.block_days,
        'max_active_codes', s.max_active_vouchers,
        'max_codes_per_day', s.max_claims_per_day,
        'payments_enabled', (select ps.payments_enabled from public.payment_settings ps where ps.id)
      ),
      'account', jsonb_build_object(
        'no_show_count', p.no_show_count,
        'blocked_until', case when p.blocked_until > now() then p.blocked_until end,
        'blocked_by_team', coalesce(p.admin_blocked_until > now(), false)
      ),
      'bookings', coalesce((
        select jsonb_agg(
          jsonb_build_object(
            'ref', b.ref,
            'title', b.title,
            'location', b.location_name,
            'address', b.address,
            'type', b.type,
            'starts_at', b.starts_at,
            'ends_at', b.ends_at,
            'status', b.status,
            'cancel_reason', b.cancel_reason,
            'seats', b.seats,
            'cancel_until', b.cancel_until,
            'can_cancel', b.status = 'aktiv'
              and case when b.type = 'einzeltermin' then now() <= b.cancel_until else now() < b.cancel_until end
          )
          order by b.position
        )
        from booking b
      ), '[]'::jsonb)
    ),
    coalesce((select jsonb_object_agg(b.ref, b.id) from booking b), '{}'::jsonb)
  from public.profiles p
  cross join public.settings s
  where p.id = p_user_id and s.id;
$$;
comment on function private.support_context(uuid) is
  'Was die KI erfährt: Regeln, Sperre, No-Shows und die letzten zehn Buchungen als B1, B2 …. Ohne Codes, Namen, E-Mail und IDs. booking_ids übersetzt B1 zurück und geht nie an die KI.';

-- Höchstens eine Mail in 15 Minuten pro Admin. Kommt dazwischen noch eine
-- Anfrage, wartet deren Mail so lange, verloren geht keine.
create function private.notify_support_team()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.email_outbox (kind, recipient_user_id, next_attempt_at)
  select 'support_anfrage', p.id, greatest(now(), coalesce(mails.last_at + interval '15 minutes', now()))
  from public.profiles p
  cross join lateral (
    select
      max(coalesce(o.sent_at, o.created_at)) as last_at,
      bool_or(o.status in ('pending', 'processing')) as queued
    from public.email_outbox o
    where o.recipient_user_id = p.id and o.kind = 'support_anfrage'
  ) mails
  where p.role = 'admin'
    and mails.queued is not true
    and (select s.emails_enabled from public.settings s where s.id);
end;
$$;

-- ----------------------------------------------------------------------------
-- 5. RPCs für Gäste
--
-- Wer gesperrt ist, darf trotzdem fragen: Die Sperre ist ein häufiger Grund.
-- ----------------------------------------------------------------------------
create function public.get_support_state()
returns table (
  ai_available boolean,
  ai_answers_left integer,
  consent_version text,
  unread boolean
)
language plpgsql
stable
security definer
set search_path = ''
as $$
#variable_conflict use_column
declare
  v_uid uuid := private.require_guest();
begin
  return query
  select
    s.ai_enabled and calls.total < s.ai_max_total,
    greatest(s.ai_max_per_user - calls.own, 0),
    (select c.version from private.support_consents c where c.user_id = v_uid and c.revoked_at is null),
    exists (
      select 1
      from public.support_conversations c
      join public.support_messages m on m.conversation_id = c.id
      where c.user_id = v_uid and m.author = 'team' and m.created_at > coalesce(c.guest_read_at, '-infinity')
    )
  from private.support_settings s
  cross join (
    select count(*)::integer as total, count(*) filter (where a.user_id = v_uid)::integer as own
    from private.support_ai_calls a
    where a.kind = 'antwort' and a.created_at > now() - interval '24 hours'
  ) calls
  where s.id;
end;
$$;
comment on function public.get_support_state is
  'Für den Chat: Ist die KI gerade erreichbar, wie viele Antworten sind für diese Person noch möglich, welcher Fassung der Einwilligung hat sie zugestimmt (null = keiner), gibt es eine ungelesene Antwort vom Team?';

create function public.accept_support_ai(p_version text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := private.require_guest();
begin
  if p_version is null or char_length(p_version) not between 1 and 40 then
    perform private.raise_error('UNGUELTIGE_EINGABE', 'Es fehlt, welchem Text zugestimmt wurde.');
  end if;
  insert into private.support_consents (user_id, version) values (v_uid, p_version)
  on conflict (user_id) do update set version = excluded.version, accepted_at = now(), revoked_at = null;
end;
$$;
comment on function public.accept_support_ai is
  'Zustimmung zum KI-Assistenten. p_version ist die Fassung des gezeigten Textes.';

create function public.revoke_support_ai()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := private.require_guest();
begin
  update private.support_consents c set revoked_at = now() where c.user_id = v_uid and c.revoked_at is null;
  update public.support_conversations c set ai_allowed = false where c.user_id = v_uid and c.ai_allowed;
end;
$$;
comment on function public.revoke_support_ai is
  'Zustimmung zurücknehmen. Die KI liest danach auch bisherige Gespräche nicht mehr, der Weg zum Team bleibt offen.';

create function public.begin_support_turn(p_message_id uuid, p_body text, p_locale text default null)
returns table (
  answer_id uuid,
  call_id bigint,
  conversation_id uuid,
  history jsonb,
  context jsonb,
  booking_ids jsonb
)
language plpgsql
security definer
set search_path = ''
as $$
#variable_conflict use_column
declare
  v_uid uuid := private.require_guest();
  v_settings private.support_settings;
  v_conversation public.support_conversations;
  v_question public.support_messages;
  v_answer_id uuid;
  v_call_id bigint;
begin
  select * into v_settings from private.support_settings s where s.id;
  if not v_settings.ai_enabled then
    perform private.raise_error('KI_NICHT_VERFUEGBAR', 'Der KI-Assistent ist gerade nicht erreichbar. Schreib gern dem Team.');
  end if;
  if not exists (select 1 from private.support_consents c where c.user_id = v_uid and c.revoked_at is null) then
    perform private.raise_error('KI_ZUSTIMMUNG_FEHLT', 'Bitte stimme zuerst zu, dass dir der KI-Assistent antwortet.');
  end if;
  if p_message_id is null then
    perform private.raise_error('UNGUELTIGE_EINGABE', 'Der Nachricht fehlt die Kennung.');
  end if;

  v_conversation := private.open_support_conversation(v_uid, p_locale);
  if v_conversation.status <> 'offen' then
    perform private.raise_error('GESPRAECH_BEIM_TEAM', 'Dein Gespräch liegt schon beim Team. Schreib einfach dort weiter.');
  end if;

  select * into v_question from public.support_messages m where m.id = p_message_id;
  if found then
    if v_question.conversation_id <> v_conversation.id or v_question.author <> 'gast' then
      perform private.raise_error('UNGUELTIGE_EINGABE', 'Diese Nachricht gehört nicht zu deinem Gespräch.');
    end if;
    -- Zweiter Versuch, obwohl die Antwort schon da ist (z. B. nach einem Funkloch)
    select m.id into v_answer_id from public.support_messages m where m.reply_to = p_message_id;
    if found then
      return query select v_answer_id, null::bigint, v_conversation.id, null::jsonb, null::jsonb, null::jsonb;
      return;
    end if;
  end if;

  -- Die Function gibt nach 40 Sekunden auf, danach darf es einen neuen Versuch geben
  if exists (
    select 1 from private.support_ai_calls a
    where a.conversation_id = v_conversation.id and a.kind = 'antwort'
      and a.outcome = 'laeuft' and a.created_at > now() - interval '60 seconds'
  ) then
    perform private.raise_error('ANTWORT_LAEUFT', 'Die Antwort ist gleich da.');
  end if;

  if (
    select count(*) from private.support_ai_calls a
    where a.user_id = v_uid and a.kind = 'antwort' and a.created_at > now() - interval '24 hours'
  ) >= v_settings.ai_max_per_user then
    perform private.raise_error('KI_LIMIT_ERREICHT', 'Mehr Antworten vom KI-Assistenten gibt es heute nicht. Das Team hilft dir weiter.');
  end if;
  if (
    select count(*) from private.support_ai_calls a
    where a.kind = 'antwort' and a.created_at > now() - interval '24 hours'
  ) >= v_settings.ai_max_total then
    perform private.raise_error('KI_NICHT_VERFUEGBAR', 'Der KI-Assistent ist gerade nicht erreichbar. Schreib gern dem Team.');
  end if;

  if v_question.id is null then
    insert into public.support_messages (id, conversation_id, author, body)
    values (p_message_id, v_conversation.id, 'gast', private.require_support_text(p_body, 1000))
    returning * into v_question;
  end if;
  update public.support_conversations c
  set ai_allowed = true, last_activity_at = clock_timestamp()
  where c.id = v_conversation.id;

  insert into private.support_ai_calls (kind, user_id, conversation_id, message_id)
  values ('antwort', v_uid, v_conversation.id, v_question.id)
  returning id into v_call_id;

  return query
  select null::uuid, v_call_id, v_conversation.id,
    private.support_history(v_conversation.id, v_question.created_at), x.context, x.booking_ids
  from private.support_context(v_uid) x;
end;
$$;
comment on function public.begin_support_turn is
  'Für die Edge Function support-chat: speichert die Frage, prüft Zustimmung und Grenzen und liefert alles, was die KI bekommt. Danach finish_support_call. p_message_id vergibt das Gerät. answer_id ist gesetzt, wenn die Frage schon beantwortet ist, dann nicht noch einmal fragen.';

create function public.send_support_message(
  p_message_id uuid default null,
  p_body text default null,
  p_locale text default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := private.require_guest();
  v_conversation public.support_conversations;
  v_existing public.support_messages;
begin
  v_conversation := private.open_support_conversation(v_uid, p_locale);
  select * into v_existing from public.support_messages m where m.id = p_message_id;

  if v_existing.id is not null then
    if v_existing.conversation_id <> v_conversation.id or v_existing.author <> 'gast' then
      perform private.raise_error('UNGUELTIGE_EINGABE', 'Diese Nachricht gehört nicht zu deinem Gespräch.');
    end if;
    -- Sonst ist es eine Frage an die KI, die jetzt ans Team geht
    if v_conversation.status <> 'offen' then
      return v_conversation.id;
    end if;
  elsif p_body is not null then
    if (
      select count(*)
      from public.support_messages m
      join public.support_conversations c on c.id = m.conversation_id
      where c.user_id = v_uid and m.author = 'gast' and m.created_at > now() - interval '24 hours'
    ) >= 40 then
      perform private.raise_error('ZU_VIELE_NACHRICHTEN', 'Du hast heute schon sehr viel geschrieben. Bitte warte auf unsere Antwort.');
    end if;
    insert into public.support_messages (id, conversation_id, author, body)
    values (coalesce(p_message_id, gen_random_uuid()), v_conversation.id, 'gast', private.require_support_text(p_body, 1000));
  elsif v_conversation.status <> 'offen' then
    return v_conversation.id;
  elsif not exists (
    select 1 from public.support_messages m where m.conversation_id = v_conversation.id and m.author = 'gast'
  ) then
    perform private.raise_error('UNGUELTIGE_EINGABE', 'Bitte schreib zuerst eine Nachricht.');
  end if;

  update public.support_conversations c
  set status = 'wartet',
      waiting_since = coalesce(c.waiting_since, clock_timestamp()),
      handed_over_at = coalesce(c.handed_over_at, now()),
      last_activity_at = clock_timestamp()
  where c.id = v_conversation.id;
  if v_conversation.status <> 'wartet' then
    perform private.notify_support_team();
  end if;
  return v_conversation.id;
end;
$$;
comment on function public.send_support_message is
  'Ans Team schreiben. Ohne p_body wird das laufende Gespräch so übergeben, wie es ist. Danach antwortet die KI nicht mehr. Höchstens 1000 Zeichen und 40 Nachrichten in 24 Stunden. Gibt das Gespräch zurück.';

create function public.rate_support_answer(p_message_id uuid, p_helpful boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := private.require_guest();
begin
  update public.support_messages m
  set helpful = p_helpful
  from public.support_conversations c
  where m.id = p_message_id and m.author = 'ki' and c.id = m.conversation_id and c.user_id = v_uid;
  if not found then
    perform private.raise_error('GESPRAECH_NICHT_GEFUNDEN', 'Diese Antwort gibt es nicht mehr.');
  end if;
end;
$$;
comment on function public.rate_support_answer is
  'Hat die Antwort der KI geholfen? null nimmt die Bewertung zurück.';

create function public.mark_support_read(p_message_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := private.require_guest();
begin
  update public.support_conversations c
  set guest_read_at = greatest(c.guest_read_at, m.created_at)
  from public.support_messages m
  where m.id = p_message_id and c.id = m.conversation_id and c.user_id = v_uid;
end;
$$;
comment on function public.mark_support_read is
  'Der Gast hat alles bis zu dieser Nachricht gesehen.';

create function public.close_my_support_conversation()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := private.require_guest();
begin
  update public.support_conversations c
  set status = 'erledigt', waiting_since = null
  where c.user_id = v_uid and c.status <> 'erledigt';
end;
$$;
comment on function public.close_my_support_conversation is
  'Das laufende Gespräch beenden, z. B. für eine neue Frage. Kein Fehler, wenn keins läuft.';

create function public.delete_my_support_history()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := private.require_guest();
begin
  delete from public.support_conversations c where c.user_id = v_uid;
  -- Die Mail enthält die Antwort des Teams
  delete from public.email_outbox o where o.recipient_user_id = v_uid and o.kind = 'support_antwort';
  delete from public.notification_outbox o where o.recipient_user_id = v_uid and o.type = 'support_antwort';
end;
$$;
comment on function public.delete_my_support_history is
  'Löscht alle eigenen Gespräche, auch laufende. Die Zustimmung zur KI bleibt, dafür gibt es revoke_support_ai.';

-- ----------------------------------------------------------------------------
-- 6. Ergebnis der KI speichern (nur Edge Functions, service_role)
-- ----------------------------------------------------------------------------
create function public.finish_support_call(
  p_call_id bigint,
  p_outcome text,
  p_body text default null,
  p_buttons jsonb default '[]'::jsonb,
  p_needs_human boolean default false,
  p_topic text default null,
  p_usage jsonb default '{}'::jsonb,
  p_error text default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_call private.support_ai_calls;
  v_status public.support_status;
  v_outcome text := p_outcome;
  v_answer_id uuid;
begin
  if p_outcome is null or p_outcome not in ('beantwortet', 'abgelehnt', 'fehler') then
    perform private.raise_error('UNGUELTIGE_EINGABE', 'Unbekanntes Ergebnis.');
  end if;

  -- Erst das Gespräch, dann den Aufruf sperren, wie in begin_support_turn
  select c.status into v_status
  from public.support_conversations c
  where c.id = (select a.conversation_id from private.support_ai_calls a where a.id = p_call_id)
  for update;
  select * into v_call from private.support_ai_calls a where a.id = p_call_id and a.outcome = 'laeuft' for update;
  if not found then
    return null;
  end if;

  if v_call.kind = 'antwort' and p_outcome = 'beantwortet' then
    if v_status = 'offen' then
      insert into public.support_messages (conversation_id, author, body, reply_to, buttons, needs_human, topic)
      values (
        v_call.conversation_id, 'ki', private.require_support_text(p_body, 4000), v_call.message_id,
        coalesce(p_buttons, '[]'::jsonb), coalesce(p_needs_human, false), p_topic
      )
      on conflict (reply_to) do nothing
      returning id into v_answer_id;
      update public.support_conversations c set last_activity_at = clock_timestamp() where c.id = v_call.conversation_id;
    end if;
    -- Inzwischen übernimmt das Team, oder das Gespräch ist gelöscht
    if v_answer_id is null then
      v_outcome := 'verworfen';
    end if;
  end if;

  update private.support_ai_calls a
  set outcome = v_outcome,
      finished_at = now(),
      model = left(p_usage ->> 'model', 100),
      input_tokens = coalesce((p_usage ->> 'input_tokens')::integer, 0),
      output_tokens = coalesce((p_usage ->> 'output_tokens')::integer, 0),
      cache_read_tokens = coalesce((p_usage ->> 'cache_read_tokens')::integer, 0),
      cache_write_tokens = coalesce((p_usage ->> 'cache_write_tokens')::integer, 0),
      error = left(p_error, 200)
  where a.id = p_call_id;
  return v_answer_id;
end;
$$;
comment on function public.finish_support_call is
  'Edge Functions support-chat und support-draft: schließt einen Aufruf ab (beantwortet, abgelehnt, fehler) und speichert die Antwort. null = nichts gespeichert, z. B. weil das Team inzwischen übernommen hat. p_usage: model, input_tokens, output_tokens, cache_read_tokens, cache_write_tokens. Nur service_role.';

-- ----------------------------------------------------------------------------
-- 7. RPCs für den Admin
-- ----------------------------------------------------------------------------
create function public.get_support_status()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_inbox jsonb;
  v_usage jsonb;
  v_errors jsonb;
  v_quality jsonb;
begin
  perform private.require_admin();

  select jsonb_build_object('waiting', count(*), 'oldest_waiting_since', min(c.waiting_since)) into v_inbox
  from public.support_conversations c
  where c.status = 'wartet';

  select jsonb_build_object(
    'answers_24h', count(*) filter (where a.kind = 'antwort' and a.created_at > now() - interval '24 hours'),
    -- auch abgebrochene, die sich nie zurückgemeldet haben
    'failed_24h', count(*) filter (
      where a.created_at > now() - interval '24 hours'
        and (a.outcome in ('fehler', 'abgelehnt') or (a.outcome = 'laeuft' and a.created_at < now() - interval '60 seconds'))
    ),
    'calls_30d', count(*),
    'input_tokens_30d', coalesce(sum(a.input_tokens), 0),
    'output_tokens_30d', coalesce(sum(a.output_tokens), 0),
    'cache_read_tokens_30d', coalesce(sum(a.cache_read_tokens), 0),
    'cache_write_tokens_30d', coalesce(sum(a.cache_write_tokens), 0)
  ) into v_usage
  from private.support_ai_calls a
  where a.created_at > now() - interval '30 days';

  select jsonb_build_object('errors_24h', coalesce(
    jsonb_agg(jsonb_build_object('error', f.error, 'count', f.n) order by f.n desc, f.error), '[]'::jsonb
  )) into v_errors
  from (
    select left(a.error, 80) as error, count(*)::integer as n
    from private.support_ai_calls a
    where a.error is not null and a.created_at > now() - interval '24 hours'
    group by 1
  ) f;

  select jsonb_build_object(
    'conversations_30d', count(*),
    'handed_over_30d', count(*) filter (where c.handed_over_at is not null),
    'helpful_30d', coalesce(sum(ratings.helpful), 0),
    'not_helpful_30d', coalesce(sum(ratings.not_helpful), 0)
  ) into v_quality
  from public.support_conversations c
  cross join lateral (
    select
      count(*) filter (where m.helpful) as helpful,
      count(*) filter (where not m.helpful) as not_helpful
    from public.support_messages m
    where m.conversation_id = c.id
  ) ratings
  where c.created_at > now() - interval '30 days';

  return (
    select jsonb_build_object(
      'ai_enabled', s.ai_enabled, 'ai_max_per_user', s.ai_max_per_user, 'ai_max_total', s.ai_max_total
    )
    from private.support_settings s
    where s.id
  ) || v_inbox || v_usage || v_errors || v_quality;
end;
$$;
comment on function public.get_support_status is
  'Nur Admin: KI-Schalter und Grenzen, wie viele Gespräche warten, Verbrauch und Fehler der letzten 24 Stunden, Kosten, Übergaben und Bewertungen der letzten 30 Tage.';

create function public.list_support_conversations(
  p_status public.support_status default null,
  p_limit integer default 50,
  p_offset integer default 0
)
returns table (
  conversation_id uuid,
  status public.support_status,
  guest_name text,
  locale text,
  last_author public.support_author,
  last_body text,
  message_count integer,
  not_helpful_count integer,
  handed_over boolean,
  waiting_since timestamptz,
  last_activity_at timestamptz,
  total_count integer
)
language plpgsql
stable
security definer
set search_path = ''
as $$
#variable_conflict use_column
begin
  perform private.require_admin();

  return query
  with page as (
    select
      c.*, nullif(concat_ws(' ', p.first_name, p.last_name), '') as guest_name,
      count(*) over ()::integer as total_count
    from public.support_conversations c
    join public.profiles p on p.id = c.user_id
    where p_status is null or c.status = p_status
    -- Wer am längsten wartet, zuerst. Sonst das Neueste zuerst.
    order by case when p_status = 'wartet' then c.waiting_since end, c.last_activity_at desc, c.id
    limit least(greatest(coalesce(p_limit, 50), 1), 100)
    offset greatest(coalesce(p_offset, 0), 0)
  )
  select
    page.id, page.status, page.guest_name, page.locale,
    last_message.author, left(last_message.body, 200),
    messages.total, messages.not_helpful,
    page.handed_over_at is not null, page.waiting_since, page.last_activity_at, page.total_count
  from page
  cross join lateral (
    select count(*)::integer as total, count(*) filter (where not m.helpful)::integer as not_helpful
    from public.support_messages m
    where m.conversation_id = page.id
  ) messages
  left join lateral (
    select m.author, m.body
    from public.support_messages m
    where m.conversation_id = page.id
    order by m.created_at desc
    limit 1
  ) last_message on true
  order by case when p_status = 'wartet' then page.waiting_since end, page.last_activity_at desc, page.id;
end;
$$;
comment on function public.list_support_conversations is
  'Nur Admin: Gespräche mit letzter Nachricht (höchstens 200 Zeichen). Mit p_status = wartet das am längsten wartende zuerst, sonst das neueste. Max. 100 pro Seite, total_count = alle Treffer.';

create function public.get_support_conversation(p_conversation_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_result jsonb;
begin
  perform private.require_admin();

  select jsonb_build_object(
    'id', c.id,
    'status', c.status,
    'locale', c.locale,
    'ai_allowed', c.ai_allowed,
    'created_at', c.created_at,
    'waiting_since', c.waiting_since,
    'handed_over_at', c.handed_over_at,
    'guest_read_at', c.guest_read_at,
    'guest', jsonb_build_object(
      'user_id', p.id,
      'first_name', p.first_name,
      'last_name', p.last_name,
      'email', u.email,
      'no_show_count', p.no_show_count,
      'blocked_until', case when p.blocked_until > now() then p.blocked_until end,
      'block_reason', case when p.admin_blocked_until > now() then p.admin_block_reason end
    ),
    'messages', coalesce((
      select jsonb_agg(
        jsonb_build_object(
          'id', m.id,
          'author', m.author,
          'body', m.body,
          'created_at', m.created_at,
          'needs_human', m.needs_human,
          'topic', m.topic,
          'helpful', m.helpful
        )
        order by m.created_at
      )
      from public.support_messages m
      where m.conversation_id = c.id
    ), '[]'::jsonb),
    -- Dieselben Buchungen, die auch die KI kennt, hier mit Code und ID
    'bookings', coalesce((
      select jsonb_agg(
        b.booking || jsonb_build_object('voucher_id', v.id, 'short_code', v.short_code)
        order by b.position
      )
      from private.support_context(c.user_id) x
      cross join lateral jsonb_array_elements(x.context -> 'bookings') with ordinality as b (booking, position)
      join public.vouchers v on v.id = (x.booking_ids ->> (b.booking ->> 'ref'))::uuid
    ), '[]'::jsonb),
    'other_conversations', coalesce((
      select jsonb_agg(
        jsonb_build_object('id', other.id, 'status', other.status, 'last_activity_at', other.last_activity_at)
        order by other.last_activity_at desc
      )
      from (
        select o.id, o.status, o.last_activity_at
        from public.support_conversations o
        where o.user_id = c.user_id and o.id <> c.id
        order by o.last_activity_at desc
        limit 10
      ) other
    ), '[]'::jsonb)
  ) into v_result
  from public.support_conversations c
  join public.profiles p on p.id = c.user_id
  join auth.users u on u.id = c.user_id
  where c.id = p_conversation_id;

  if v_result is null then
    perform private.raise_error('GESPRAECH_NICHT_GEFUNDEN', 'Dieses Gespräch gibt es nicht mehr.');
  end if;
  return v_result;
end;
$$;
comment on function public.get_support_conversation is
  'Nur Admin: ein Gespräch mit allen Nachrichten, dem Gast, seinen letzten zehn Buchungen und seinen übrigen Gesprächen.';

create function public.begin_support_draft(p_conversation_id uuid)
returns table (call_id bigint, locale text, history jsonb, context jsonb)
language plpgsql
security definer
set search_path = ''
as $$
#variable_conflict use_column
declare
  v_conversation public.support_conversations;
  v_call_id bigint;
begin
  perform private.require_admin();

  select * into v_conversation from public.support_conversations c where c.id = p_conversation_id;
  if not found then
    perform private.raise_error('GESPRAECH_NICHT_GEFUNDEN', 'Dieses Gespräch gibt es nicht mehr.');
  end if;
  if not v_conversation.ai_allowed then
    perform private.raise_error('KI_ZUSTIMMUNG_FEHLT', 'Dieses Gespräch darf die KI nicht lesen. Bitte antworte selbst.');
  end if;
  if not (select s.ai_enabled from private.support_settings s where s.id) then
    perform private.raise_error('KI_NICHT_VERFUEGBAR', 'Der KI-Assistent ist ausgeschaltet.');
  end if;

  -- Ohne user_id: Entwürfe zählen nicht für die Grenze des Gastes
  insert into private.support_ai_calls (kind, conversation_id) values ('entwurf', p_conversation_id)
  returning id into v_call_id;

  return query
  select v_call_id, v_conversation.locale, private.support_history(p_conversation_id, p_limit => 30), x.context
  from private.support_context(v_conversation.user_id) x;
end;
$$;
comment on function public.begin_support_draft is
  'Nur Admin, für die Edge Function support-draft: Verlauf und Buchungen für einen Antwortvorschlag. Nur wenn die KI das Gespräch lesen darf. Danach finish_support_call.';

create function public.reply_support(
  p_conversation_id uuid,
  p_body text,
  p_last_message_id uuid default null,
  p_message_id uuid default null
)
returns public.support_status
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_admin uuid := private.require_admin();
  v_body text := private.require_support_text(p_body, 4000);
  v_conversation public.support_conversations;
  v_unseen_since timestamptz;
begin
  select * into v_conversation from public.support_conversations c where c.id = p_conversation_id for update;
  if not found then
    perform private.raise_error('GESPRAECH_NICHT_GEFUNDEN', 'Dieses Gespräch gibt es nicht mehr.');
  end if;
  -- Zweimal geklickt: Die Antwort ist schon raus
  if exists (
    select 1 from public.support_messages m
    where m.id = p_message_id and m.conversation_id = p_conversation_id and m.author = 'team'
  ) then
    return v_conversation.status;
  end if;
  if v_conversation.status = 'erledigt' and exists (
    select 1 from public.support_conversations c
    where c.user_id = v_conversation.user_id and c.status <> 'erledigt'
  ) then
    perform private.raise_error('STATUS_UNGUELTIG', 'Es läuft schon ein neueres Gespräch mit dieser Person. Bitte antworte dort.');
  end if;

  -- Kam noch etwas vom Gast, während die Antwort entstand? Dann bleibt es liegen.
  select min(m.created_at) into v_unseen_since
  from public.support_messages m
  join public.support_messages seen on seen.id = p_last_message_id
  where m.conversation_id = p_conversation_id and seen.conversation_id = p_conversation_id
    and m.author = 'gast' and m.created_at > seen.created_at;

  insert into public.support_messages (id, conversation_id, author, body, team_user_id)
  values (coalesce(p_message_id, gen_random_uuid()), p_conversation_id, 'team', v_body, v_admin);
  update public.support_conversations c
  set status = case when v_unseen_since is null then 'beantwortet' else 'wartet' end::public.support_status,
      waiting_since = v_unseen_since,
      handed_over_at = coalesce(c.handed_over_at, now()),
      last_activity_at = clock_timestamp()
  where c.id = p_conversation_id
  returning * into v_conversation;

  insert into public.notification_outbox (type, recipient_user_id, payload)
  values ('support_antwort', v_conversation.user_id, '{}'::jsonb);
  perform private.queue_email('support_antwort', v_conversation.user_id, jsonb_build_object('answer', v_body));
  return v_conversation.status;
end;
$$;
comment on function public.reply_support is
  'Nur Admin: antwortet dem Gast (max. 4000 Zeichen), dazu Push und E-Mail. p_last_message_id ist die letzte Nachricht, die beim Schreiben zu sehen war: Hat der Gast danach noch etwas geschrieben, bleibt das Gespräch auf wartet. p_message_id verhindert doppeltes Senden. Gibt den neuen Status zurück.';

create function public.close_support(p_conversation_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.require_admin();
  update public.support_conversations c set status = 'erledigt', waiting_since = null where c.id = p_conversation_id;
  if not found then
    perform private.raise_error('GESPRAECH_NICHT_GEFUNDEN', 'Dieses Gespräch gibt es nicht mehr.');
  end if;
end;
$$;
comment on function public.close_support is
  'Nur Admin: Gespräch als erledigt markieren. Der Gast bekommt keine Nachricht, seine nächste Frage beginnt ein neues Gespräch.';

create function public.set_support_ai(
  p_enabled boolean,
  p_max_per_user integer default null,
  p_max_total integer default null
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_admin uuid := private.require_admin();
begin
  if p_enabled is null or p_max_per_user not between 1 and 200 or p_max_total not between 1 and 10000 then
    perform private.raise_error('UNGUELTIGE_EINGABE', 'Erlaubt in 24 Stunden: 1–200 Antworten pro Person, 1–10000 insgesamt.');
  end if;
  update private.support_settings s
  set ai_enabled = p_enabled,
      ai_max_per_user = coalesce(p_max_per_user, s.ai_max_per_user),
      ai_max_total = coalesce(p_max_total, s.ai_max_total),
      updated_at = now(),
      updated_by = v_admin
  where s.id;
  return p_enabled;
end;
$$;
comment on function public.set_support_ai is
  'Nur Admin: KI-Assistent ein- oder ausschalten, wahlweise mit neuen Grenzen für 24 Stunden. Das Postfach bleibt in beiden Fällen an.';

-- ----------------------------------------------------------------------------
-- 8. Aufräumen: zusätzlich die Gespräche. Der Rest ist unverändert.
-- ----------------------------------------------------------------------------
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
  v_unconfirmed integer;
  v_waitlist integer;
  v_support_closed integer;
  v_support integer;
begin
  delete from cron.job_run_details d where d.end_time < now() - interval '7 days';
  get diagnostics v_cron = row_count;

  -- Erledigte Benachrichtigungen. Doppelte entstehen dadurch nicht: Erinnerungen
  -- gibt es nur vor dem Termin, Absagen und neue Angebote nur im Moment selbst.
  delete from public.notification_outbox o
  where o.status in ('sent', 'failed') and o.created_at < now() - interval '30 days';
  get diagnostics v_outbox = row_count;

  -- Sieben Tage nach der letzten Bestätigungsmail ist der Platz weg. Kam noch
  -- keine Mail an (Versand aus oder gestört), bleibt er stehen. Muss vor dem
  -- Leeren des Ausgangs laufen, dort steht, wann die Mail rausging.
  delete from public.waitlist_entries w
  where w.confirmed_at is null
    and (
      select max(o.sent_at) from public.email_outbox o
      where o.waitlist_number = w.number and o.kind = 'warteliste_bestaetigung'
    ) < now() - interval '7 days'
    and not exists (
      select 1 from public.email_outbox o
      where o.waitlist_number = w.number and o.kind = 'warteliste_bestaetigung' and o.status in ('pending', 'processing')
    );
  get diagnostics v_unconfirmed = row_count;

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

  -- Gespräche, in denen sich nichts mehr tut, sind erledigt. Was auf das Team
  -- wartet, schließt sich nie von selbst.
  update public.support_conversations c
  set status = 'erledigt'
  where (c.status = 'offen' and c.last_activity_at < now() - interval '1 day')
    or (c.status = 'beantwortet' and c.last_activity_at < now() - interval '7 days');
  get diagnostics v_support_closed = row_count;

  -- Reine KI-Gespräche nach 90 Tagen, Gespräche mit dem Team nach 12 Monaten
  delete from public.support_conversations c
  where c.last_activity_at < now()
    - case when c.handed_over_at is null then interval '90 days' else interval '12 months' end;
  get diagnostics v_support = row_count;

  -- Für die Grenze zählen 24 Stunden, danach muss niemand wissen, wer es war
  update private.support_ai_calls a set user_id = null
  where a.user_id is not null and a.created_at < now() - interval '2 days';
  delete from private.support_ai_calls a where a.created_at < now() - interval '12 months';
  delete from private.support_consents c where c.revoked_at < now() - interval '12 months';

  return jsonb_build_object(
    'cron_runs', v_cron,
    'notifications', v_outbox,
    'emails', v_emails,
    'views_anonymized', v_views,
    'waitlist_attempts', v_attempts,
    'waitlist_unconfirmed', v_unconfirmed,
    'waitlist_entries', v_waitlist,
    'support_closed', v_support_closed,
    'support_deleted', v_support
  );
end;
$$;
comment on function private.run_cleanup() is
  'pg_cron, nachts: löscht Cron-Protokoll älter als 7 Tage, erledigte Benachrichtigungen und E-Mails älter als 30 Tage, Prüfsummen der Warteliste älter als 1 Tag und Plätze, deren Adresse 7 Tage nach der Mail nicht bestätigt ist. Anonymisiert Angebotsaufrufe älter als 90 Tage. Drei Monate nach settings.launch_at wird die ganze Warteliste gelöscht. Support: schließt ruhende Gespräche (KI nach 1 Tag, vom Team beantwortet nach 7 Tagen) und löscht sie nach 90 Tagen, mit Beteiligung des Teams nach 12 Monaten.';

-- ----------------------------------------------------------------------------
-- Rechte
-- ----------------------------------------------------------------------------
revoke all on table private.support_settings, private.support_consents, private.support_ai_calls
  from public, anon, authenticated;

revoke all on function private.require_guest() from public, anon, authenticated;
revoke all on function private.require_support_text(text, integer) from public, anon, authenticated;
revoke all on function private.open_support_conversation(uuid, text) from public, anon, authenticated;
revoke all on function private.support_history(uuid, timestamptz, integer) from public, anon, authenticated;
revoke all on function private.support_context(uuid) from public, anon, authenticated;
revoke all on function private.notify_support_team() from public, anon, authenticated;

revoke all on function public.get_support_state() from public;
revoke all on function public.accept_support_ai(text) from public;
revoke all on function public.revoke_support_ai() from public;
revoke all on function public.begin_support_turn(uuid, text, text) from public;
revoke all on function public.send_support_message(uuid, text, text) from public;
revoke all on function public.rate_support_answer(uuid, boolean) from public;
revoke all on function public.mark_support_read(uuid) from public;
revoke all on function public.close_my_support_conversation() from public;
revoke all on function public.delete_my_support_history() from public;
revoke all on function public.get_support_status() from public;
revoke all on function public.list_support_conversations(public.support_status, integer, integer) from public;
revoke all on function public.get_support_conversation(uuid) from public;
revoke all on function public.begin_support_draft(uuid) from public;
revoke all on function public.reply_support(uuid, text, uuid, uuid) from public;
revoke all on function public.close_support(uuid) from public;
revoke all on function public.set_support_ai(boolean, integer, integer) from public;

grant execute on function public.get_support_state() to authenticated;
grant execute on function public.accept_support_ai(text) to authenticated;
grant execute on function public.revoke_support_ai() to authenticated;
grant execute on function public.begin_support_turn(uuid, text, text) to authenticated;
grant execute on function public.send_support_message(uuid, text, text) to authenticated;
grant execute on function public.rate_support_answer(uuid, boolean) to authenticated;
grant execute on function public.mark_support_read(uuid) to authenticated;
grant execute on function public.close_my_support_conversation() to authenticated;
grant execute on function public.delete_my_support_history() to authenticated;
grant execute on function public.get_support_status() to authenticated;
grant execute on function public.list_support_conversations(public.support_status, integer, integer) to authenticated;
grant execute on function public.get_support_conversation(uuid) to authenticated;
grant execute on function public.begin_support_draft(uuid) to authenticated;
grant execute on function public.reply_support(uuid, text, uuid, uuid) to authenticated;
grant execute on function public.close_support(uuid) to authenticated;
grant execute on function public.set_support_ai(boolean, integer, integer) to authenticated;

revoke all on function public.finish_support_call(bigint, text, text, jsonb, boolean, text, jsonb, text)
  from public, anon, authenticated;
grant execute on function public.finish_support_call(bigint, text, text, jsonb, boolean, text, jsonb, text)
  to service_role;
