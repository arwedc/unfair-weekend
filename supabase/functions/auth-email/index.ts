/**
 * Edge Function „auth-email“: „Send Email Hook“ von Supabase Auth. Ersetzt den
 * eingebauten Versand für Bestätigung, neues Passwort und Codes.
 *
 * Supabase schickt kein JWT, sondern eine Signatur (Standard Webhooks) mit dem
 * Secret SEND_EMAIL_HOOK_SECRET. verify_jwt = false (siehe supabase/config.toml).
 * Supabase wartet höchstens 5 Sekunden, deshalb das kurze Zeitlimit.
 * Codes und Adressen stehen nie im Log.
 *
 * Einrichtung und Secrets: docs/E-MAILS.md
 * Deploy (ohne Docker): pnpm supabase functions deploy auth-email --use-api --no-verify-jwt
 */
import { authEmails, verifySignature, type AuthEmailEvent } from '../_shared/email/auth.ts';
import { renderEmail } from '../_shared/email/layout.ts';
import { readConfig, sendEmail } from '../_shared/email/provider.ts';

function failure(status: number, message: string): Response {
  return Response.json({ error: { http_code: status, message } }, { status });
}

export default {
  async fetch(req: Request): Promise<Response> {
    if (req.method !== 'POST') return failure(405, 'METHODE_NICHT_ERLAUBT');

    const body = await req.text();
    const secret = Deno.env.get('SEND_EMAIL_HOOK_SECRET') ?? '';
    if (!secret) {
      console.error('SECRET_FEHLT: SEND_EMAIL_HOOK_SECRET');
      return failure(500, 'NICHT_EINGERICHTET');
    }
    if (!(await verifySignature(secret, req.headers, body)))
      return failure(401, 'SIGNATUR_UNGUELTIG');

    try {
      const config = readConfig((name) => Deno.env.get(name));
      const mails = authEmails(JSON.parse(body) as AuthEmailEvent);
      const results = await Promise.all(
        mails.map((mail) =>
          sendEmail(config, mail.to, renderEmail(mail.content, mail.locale, config.footer), {
            timeoutMs: 4000,
          }),
        ),
      );
      const failed = results.find((result) => !result.ok);
      if (failed && !failed.ok) {
        console.error('Versand fehlgeschlagen', failed.error);
        return failure(500, failed.error);
      }
      return Response.json({});
    } catch (error) {
      // JSON-Fehler können Teile des Inhalts zitieren, deshalb nur eigene Texte ausgeben
      const message =
        error instanceof Error && error.message.startsWith('SECRET_')
          ? error.message
          : 'UNERWARTET';
      console.error(message);
      return failure(500, message);
    }
  },
};
