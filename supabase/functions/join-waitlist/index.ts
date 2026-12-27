/**
 * Edge Function „join-waitlist“: auf die Warteliste setzen, nachdem Cloudflare Turnstile geprüft
 * hat, dass ein Mensch davorsitzt. Gebraucht wird sie nur mit eingeschaltetem Bot-Schutz
 * (settings.waitlist_captcha), sonst ruft die Website join_waitlist direkt auf.
 *
 * Aufruf aus dem Browser, ohne Anmeldung, mit dem Publishable Key:
 *   supabase.functions.invoke('join-waitlist', {
 *     body: { captcha, email, city, figure, locale, invited_by },
 *   });
 *   // data = wie join_waitlist: { already_waiting, token, number, ahead, mail_sent }
 *
 * Fehler: { error: { code, message } } mit HTTP 400, 403 (BOT_SCHUTZ) oder 500.
 * Secret: TURNSTILE_SECRET_KEY. Einrichtung: docs/BOT-SCHUTZ.md
 * Deploy (ohne Docker): pnpm supabase functions deploy join-waitlist --use-api --no-verify-jwt
 */
import { withSupabase } from 'npm:@supabase/server@1.9.2';
import { passedTurnstile, visitorIp } from '../_shared/turnstile.ts';

interface JoinBody {
  captcha?: unknown;
  email?: unknown;
  city?: unknown;
  figure?: unknown;
  locale?: unknown;
  invited_by?: unknown;
}

const text = (value: unknown): string | null =>
  typeof value === 'string' && value.length <= 300 ? value : null;

function fail(status: number, code: string, message: string): Response {
  return Response.json({ error: { code, message } }, { status });
}

export default {
  fetch: withSupabase({ auth: 'publishable' }, async (req, ctx) => {
    if (req.method !== 'POST') {
      return fail(405, 'UNGUELTIGE_EINGABE', 'Bitte per POST aufrufen.');
    }
    const secret = Deno.env.get('TURNSTILE_SECRET_KEY');
    if (!secret) {
      console.error('join-waitlist: TURNSTILE_SECRET_KEY fehlt');
      return fail(500, 'BOT_SCHUTZ', 'Der Bot-Schutz ist nicht eingerichtet.');
    }

    const body = (await req.json().catch(() => null)) as JoinBody | null;
    const ip = visitorIp(req.headers);
    if (!(await passedTurnstile(secret, body?.captcha, ip))) {
      return fail(403, 'BOT_SCHUTZ', 'Die Sicherheitsprüfung hat nicht geklappt.');
    }

    const { data, error } = await ctx.supabaseAdmin
      .rpc('join_waitlist_checked', {
        p_email: text(body?.email),
        p_city: text(body?.city),
        p_figure: text(body?.figure),
        p_locale: text(body?.locale) ?? 'de',
        p_invited_by: Number.isInteger(body?.invited_by) ? body?.invited_by : null,
        p_ip: ip,
      })
      .single();
    if (error) {
      // P0001 = Regel aus der Datenbank, der Code steht in message (packages/shared kennt den Text)
      if (error.code === 'P0001') return fail(400, error.message, error.details ?? '');
      console.error('join-waitlist:', error.code, error.message);
      return error.code?.startsWith('22') || error.code?.startsWith('23')
        ? fail(400, 'UNGUELTIGE_EINGABE', 'Bitte prüfe deine Eingaben.')
        : fail(500, 'UNBEKANNT', 'Das hat gerade nicht geklappt.');
    }
    return Response.json(data);
  }),
};
