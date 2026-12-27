/**
 * Edge Function „send-push“: verschickt fällige Einträge der notification_outbox
 * über die Expo-Push-API (iOS und Android).
 *
 * Aufruf: nur pg_cron über private.invoke_push_worker(), mit dem Secret Key im
 * apikey-Header (kein Bearer). verify_jwt = false (siehe supabase/config.toml).
 *
 * Ablauf pro Runde:
 *   1. claim_push_batch holt bis zu 100 fällige Einträge samt Push-Tokens.
 *   2. Pro Eintrag und Gerät eine Nachricht, an Expo in Paketen zu 100.
 *   3. finish_push_batch meldet zurück: verschickt, erneut versuchen oder
 *      endgültig fehlgeschlagen; ungültige Tokens (DeviceNotRegistered) werden gelöscht.
 *
 * Texte in der Sprache des Geräts: ../_shared/push/content.ts.
 *
 * Optional: Secret EXPO_ACCESS_TOKEN, falls „Enhanced Security for Push“ im Expo-Konto aktiv ist.
 * Deploy (ohne Docker): pnpm supabase functions deploy send-push --use-api --no-verify-jwt
 */
import { withSupabase } from 'npm:@supabase/server@1.9.2';
import { pushContent, type PushContent, type PushRow } from '../_shared/push/content.ts';

const EXPO_PUSH_URL = 'https://exp.host/--/api/v2/push/send';
/** Expo nimmt höchstens 100 Nachrichten pro Anfrage. */
const EXPO_CHUNK = 100;
const CLAIM_LIMIT = 100;
/** Mehr Runden pro Aufruf sind nicht nötig, der Cron-Job läuft jede Minute. */
const MAX_ROUNDS = 5;

/** Fehler, bei denen ein neuer Versuch nichts bringt. */
const PERMANENT_ERRORS = new Set([
  'DeviceNotRegistered',
  'MessageTooBig',
  'InvalidCredentials',
  'MismatchSenderId',
  'PAYLOAD_UNVOLLSTAENDIG',
  'KEIN_GERAET',
]);

interface OutboxRow extends PushRow {
  outbox_id: number;
  recipient_id: string;
  attempts: number;
  tokens: string[] | null;
  /** Sprache je Gerät, gleiche Reihenfolge wie tokens. */
  locales: string[] | null;
}

interface ExpoMessage {
  to: string;
  title: string;
  body: string;
  data: { url: string; outboxId: number };
  /** Fehlt bei neuen Angeboten: Die sollen nicht klingeln. */
  sound?: 'default';
  priority: 'high' | 'normal';
  channelId: PushContent['channel'];
  /** Unix-Zeit in Sekunden */
  expiration?: number;
}

interface ExpoTicket {
  status: 'ok' | 'error';
  id?: string;
  message?: string;
  details?: { error?: string };
}

interface Failure {
  id: number;
  error: string;
  retry: boolean;
}

// ---------------------------------------------------------------------------
// Versand
// ---------------------------------------------------------------------------

/** Schickt Nachrichten an Expo. Liefert pro Nachricht ein Ticket (gleiche Reihenfolge). */
async function sendToExpo(messages: ExpoMessage[]): Promise<ExpoTicket[]> {
  const headers: Record<string, string> = {
    accept: 'application/json',
    'accept-encoding': 'gzip, deflate',
    'content-type': 'application/json',
  };
  const accessToken = Deno.env.get('EXPO_ACCESS_TOKEN');
  if (accessToken) headers.authorization = `Bearer ${accessToken}`;

  const tickets: ExpoTicket[] = [];
  for (let start = 0; start < messages.length; start += EXPO_CHUNK) {
    const chunk = messages.slice(start, start + EXPO_CHUNK);
    let chunkTickets: ExpoTicket[];
    try {
      const response = await fetch(EXPO_PUSH_URL, {
        method: 'POST',
        headers,
        body: JSON.stringify(chunk),
      });
      const json = (await response.json().catch(() => null)) as {
        data?: ExpoTicket[];
        errors?: { code?: string }[];
      } | null;
      if (!response.ok || !Array.isArray(json?.data) || json.data.length !== chunk.length) {
        const code = json?.errors?.[0]?.code ?? `HTTP_${response.status}`;
        chunkTickets = chunk.map(() => ({ status: 'error', details: { error: code } }));
      } else {
        chunkTickets = json.data;
      }
    } catch {
      chunkTickets = chunk.map(() => ({ status: 'error', details: { error: 'NETZWERK' } }));
    }
    tickets.push(...chunkTickets);
  }
  return tickets;
}

interface RoundResult {
  sentIds: number[];
  failed: Failure[];
  invalidTokens: string[];
}

/** Baut Nachrichten, verschickt sie und wertet die Tickets pro Outbox-Eintrag aus. */
async function deliver(rows: OutboxRow[]): Promise<RoundResult> {
  const result: RoundResult = { sentIds: [], failed: [], invalidTokens: [] };
  const messages: ExpoMessage[] = [];
  const owners: number[] = [];

  for (const row of rows) {
    const devices = (row.tokens ?? [])
      .map(
        (token, index) => ({ token, locale: row.locales?.[index] === 'en' ? 'en' : 'de' }) as const,
      )
      .filter(({ token }) => token.trim() !== '');
    if (devices.length === 0) {
      result.failed.push({ id: row.outbox_id, error: 'KEIN_GERAET', retry: false });
      continue;
    }
    for (const { token, locale } of devices) {
      const content = pushContent(row, locale);
      if (!content) {
        result.failed.push({ id: row.outbox_id, error: 'PAYLOAD_UNVOLLSTAENDIG', retry: false });
        break;
      }
      const quiet = content.channel === 'angebote';
      messages.push({
        to: token,
        title: content.title,
        body: content.body,
        data: { url: content.url, outboxId: row.outbox_id },
        ...(quiet ? {} : { sound: 'default' }),
        priority: quiet ? 'normal' : 'high',
        channelId: content.channel,
        ...(content.validUntil
          ? { expiration: Math.floor(content.validUntil.getTime() / 1000) }
          : {}),
      });
      owners.push(row.outbox_id);
    }
  }

  if (messages.length === 0) return result;
  const tickets = await sendToExpo(messages);

  const perRow = new Map<number, { ok: boolean; errors: string[] }>();
  tickets.forEach((ticket, index) => {
    const id = owners[index];
    const message = messages[index];
    if (id === undefined || message === undefined) return;
    const entry = perRow.get(id) ?? { ok: false, errors: [] };
    if (ticket.status === 'ok') {
      entry.ok = true;
    } else {
      const error = ticket.details?.error ?? 'UNBEKANNT';
      entry.errors.push(error);
      if (error === 'DeviceNotRegistered') result.invalidTokens.push(message.to);
    }
    perRow.set(id, entry);
  });

  for (const [id, entry] of perRow) {
    if (entry.ok) {
      result.sentIds.push(id);
      continue;
    }
    const retry = entry.errors.some((error) => !PERMANENT_ERRORS.has(error));
    result.failed.push({ id, error: entry.errors.join(', ').slice(0, 500), retry });
  }
  return result;
}

export default {
  fetch: withSupabase({ auth: 'secret' }, async (_req, ctx) => {
    const totals = { processed: 0, sent: 0, retry: 0, failed: 0, tokens_removed: 0 };

    for (let round = 0; round < MAX_ROUNDS; round += 1) {
      const { data, error } = await ctx.supabaseAdmin.rpc('claim_push_batch', {
        p_limit: CLAIM_LIMIT,
      });
      if (error) {
        return Response.json(
          { error: { code: 'CLAIM_FEHLGESCHLAGEN', message: error.message }, ...totals },
          { status: 500 },
        );
      }

      const rows = (data ?? []) as OutboxRow[];
      if (rows.length === 0) break;

      const outcome = await deliver(rows);
      const { data: finished, error: finishError } = await ctx.supabaseAdmin.rpc(
        'finish_push_batch',
        {
          p_sent_ids: outcome.sentIds,
          p_failed: outcome.failed,
          p_invalid_tokens: [...new Set(outcome.invalidTokens)],
        },
      );
      if (finishError) {
        // Die Einträge bleiben auf 'processing' und werden nach 10 Minuten erneut fällig.
        return Response.json(
          { error: { code: 'FINISH_FEHLGESCHLAGEN', message: finishError.message }, ...totals },
          { status: 500 },
        );
      }

      const counts = (finished ?? {}) as Partial<typeof totals>;
      totals.processed += rows.length;
      totals.sent += counts.sent ?? 0;
      totals.retry += counts.retry ?? 0;
      totals.failed += counts.failed ?? 0;
      totals.tokens_removed += counts.tokens_removed ?? 0;

      if (rows.length < CLAIM_LIMIT) break;
    }

    return Response.json(totals);
  }),
};
