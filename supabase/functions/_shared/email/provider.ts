/**
 * Versand über Brevo oder Resend. Der Dienst ist nur eine Einstellung, der Rest
 * des Codes kennt ihn nicht.
 *
 * Function-Secrets:
 *   EMAIL_PROVIDER   brevo oder resend
 *   EMAIL_API_KEY    Schlüssel des Dienstes
 *   EMAIL_FROM       Hereinspaziert <hallo@…>, Domain muss beim Dienst bestätigt sein
 *   EMAIL_REPLY_TO   optional: Postfach für Antworten (Widersprüche landen hier)
 *   EMAIL_OPERATOR   optional: Pflichtangaben für die Fußzeile
 *   EMAIL_ONLY_TO    optional: Nur diese Adressen oder @domains anschreiben, mit
 *                    Komma getrennt. Im Dev-Projekt setzen, dort gibt es Fantasie-Adressen.
 *   SITE_URL         Adresse der Website
 */
import type { Footer, RenderedEmail } from './layout.ts';

export type Env = (name: string) => string | undefined;

export interface EmailConfig {
  provider: 'brevo' | 'resend';
  apiKey: string;
  from: { name: string; email: string };
  replyTo: string | null;
  onlyTo: string[];
  footer: Footer;
}

export type SendResult =
  | { ok: true }
  /** stop: Der Dienst nimmt gerade gar nichts an (Schlüssel, Guthaben, Limit). */
  | { ok: false; error: string; retry: boolean; stop: boolean };

/** Liest die Einstellungen. Wirft mit dem Namen der fehlenden, nie mit einem Wert. */
export function readConfig(env: Env): EmailConfig {
  const required = (name: string) => {
    const value = env(name)?.trim();
    if (!value) throw new Error(`SECRET_FEHLT: ${name}`);
    return value;
  };
  const provider = required('EMAIL_PROVIDER').toLowerCase();
  if (provider !== 'brevo' && provider !== 'resend')
    throw new Error('SECRET_UNGUELTIG: EMAIL_PROVIDER');

  const from = /^(?:"?([^"<>]*?)"?\s*<)?([^\s<>@]+@[^\s<>@]+)>?$/.exec(required('EMAIL_FROM'));
  if (!from?.[2]) throw new Error('SECRET_UNGUELTIG: EMAIL_FROM');

  return {
    provider,
    apiKey: required('EMAIL_API_KEY'),
    from: { name: from[1]?.trim() || 'Hereinspaziert', email: from[2] },
    replyTo: env('EMAIL_REPLY_TO')?.trim() || null,
    onlyTo: (env('EMAIL_ONLY_TO') ?? '')
      .split(',')
      .map((entry) => entry.trim().toLowerCase())
      .filter(Boolean),
    footer: {
      siteUrl: required('SITE_URL').replace(/\/+$/, ''),
      operator: env('EMAIL_OPERATOR')?.trim() ?? '',
    },
  };
}

export function isAllowedRecipient(config: Pick<EmailConfig, 'onlyTo'>, to: string): boolean {
  if (config.onlyTo.length === 0) return true;
  const address = to.trim().toLowerCase();
  return config.onlyTo.some((entry) =>
    entry.startsWith('@') ? address.endsWith(entry) : address === entry,
  );
}

export async function sendEmail(
  config: EmailConfig,
  to: string,
  email: RenderedEmail,
  options: { idempotencyKey?: string; timeoutMs?: number; fetch?: typeof fetch } = {},
): Promise<SendResult> {
  if (!isAllowedRecipient(config, to)) {
    return { ok: false, error: 'NICHT_FREIGEGEBEN', retry: false, stop: false };
  }

  const { name, email: address } = config.from;
  const request =
    config.provider === 'brevo'
      ? {
          url: 'https://api.brevo.com/v3/smtp/email',
          headers: { 'api-key': config.apiKey },
          body: {
            sender: { name, email: address },
            to: [{ email: to }],
            ...(config.replyTo ? { replyTo: { email: config.replyTo } } : {}),
            subject: email.subject,
            htmlContent: email.html,
            textContent: email.text,
          },
        }
      : {
          url: 'https://api.resend.com/emails',
          headers: {
            Authorization: `Bearer ${config.apiKey}`,
            ...(options.idempotencyKey ? { 'Idempotency-Key': options.idempotencyKey } : {}),
          },
          body: {
            from: `${name} <${address}>`,
            to: [to],
            ...(config.replyTo ? { reply_to: config.replyTo } : {}),
            subject: email.subject,
            html: email.html,
            text: email.text,
          },
        };

  try {
    const response = await (options.fetch ?? fetch)(request.url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        ...request.headers,
      },
      body: JSON.stringify(request.body),
      signal: AbortSignal.timeout(options.timeoutMs ?? 10_000),
    });
    await response.body?.cancel();
    if (response.ok) return { ok: true };
    // Nur der Status: Die Antwort des Dienstes kann die Adresse enthalten
    return {
      ok: false,
      error: `HTTP_${response.status}`,
      retry: true,
      stop: [401, 402, 403, 429].includes(response.status),
    };
  } catch {
    return { ok: false, error: 'DIENST_NICHT_ERREICHBAR', retry: true, stop: true };
  }
}
