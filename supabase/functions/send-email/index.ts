/**
 * Edge Function „send-email“: verschickt fällige Einträge der email_outbox.
 *
 * Aufruf: nur pg_cron über private.invoke_email_worker(), mit dem Secret Key im
 * apikey-Header. verify_jwt = false (siehe supabase/config.toml).
 * Einrichtung und Secrets: docs/E-MAILS.md
 * Deploy (ohne Docker): pnpm supabase functions deploy send-email --use-api --no-verify-jwt
 */
import { withSupabase } from 'npm:@supabase/server@1.9.2';
import { renderEmail } from '../_shared/email/layout.ts';
import { notificationContent, type OutboxEmail } from '../_shared/email/notifications.ts';
import {
  readConfig,
  sendEmail,
  type EmailConfig,
  type SendResult,
} from '../_shared/email/provider.ts';

const CLAIM_LIMIT = 20;
const MAX_ROUNDS = 3;
/** Resend erlaubt nur wenige Anfragen pro Sekunde. */
const PAUSE_MS = { brevo: 50, resend: 550 };

interface ClaimedRow extends OutboxEmail {
  outbox_id: number;
  email: string;
}

export default {
  fetch: withSupabase({ auth: 'secret' }, async (_req, ctx) => {
    let config: EmailConfig;
    try {
      config = readConfig((name) => Deno.env.get(name));
    } catch (error) {
      // Vor dem Abholen: Die Einträge bleiben liegen und verbrauchen keinen Versuch
      const message = error instanceof Error ? error.message : 'UNBEKANNT';
      console.error(message);
      return Response.json({ error: { code: 'NICHT_EINGERICHTET', message } }, { status: 500 });
    }

    const totals = { sent: 0, retry: 0, failed: 0 };
    for (let round = 0; round < MAX_ROUNDS; round += 1) {
      const { data, error } = await ctx.supabaseAdmin.rpc('claim_email_batch', {
        p_limit: CLAIM_LIMIT,
      });
      if (error) {
        console.error('claim_email_batch', error.message);
        return Response.json(
          { error: { code: 'CLAIM_FEHLGESCHLAGEN' }, ...totals },
          { status: 500 },
        );
      }
      const rows = (data ?? []) as ClaimedRow[];
      if (rows.length === 0) break;

      const sent: number[] = [];
      const failed: { id: number; error: string; retry: boolean }[] = [];
      let stopped: Extract<SendResult, { ok: false }> | null = null;

      for (const row of rows) {
        // Nimmt der Dienst nichts mehr an, den Rest gar nicht erst versuchen
        if (stopped) {
          failed.push({ id: row.outbox_id, error: stopped.error, retry: true });
          continue;
        }
        const content = notificationContent(
          { ...row, payload: row.payload ?? {} },
          config.footer.siteUrl,
        );
        if (!content) {
          failed.push({ id: row.outbox_id, error: 'PAYLOAD_UNVOLLSTAENDIG', retry: false });
          continue;
        }
        const result = await sendEmail(
          config,
          row.email,
          renderEmail(content, row.locale, config.footer),
          {
            idempotencyKey: `hereinspaziert-outbox-${row.outbox_id}`,
          },
        );
        if (result.ok) {
          sent.push(row.outbox_id);
          await new Promise((resolve) => setTimeout(resolve, PAUSE_MS[config.provider]));
        } else {
          failed.push({ id: row.outbox_id, error: result.error, retry: result.retry });
          if (result.stop) stopped = result;
        }
      }

      const { data: finished, error: finishError } = await ctx.supabaseAdmin.rpc(
        'finish_email_batch',
        {
          p_sent_ids: sent,
          p_failed: failed,
        },
      );
      if (finishError) {
        // Die Einträge bleiben auf 'processing' und werden nach 10 Minuten erneut fällig
        console.error('finish_email_batch', finishError.message);
        return Response.json(
          { error: { code: 'FINISH_FEHLGESCHLAGEN' }, ...totals },
          { status: 500 },
        );
      }
      const counts = (finished ?? {}) as Partial<typeof totals>;
      totals.sent += counts.sent ?? 0;
      totals.retry += counts.retry ?? 0;
      totals.failed += counts.failed ?? 0;
      if (stopped || rows.length < CLAIM_LIMIT) break;
    }
    return Response.json(totals);
  }),
};
