/**
 * Texte der Anmelde-Mails und Prüfung der Signatur von Supabase Auth.
 *
 * Keine Namen aus dem Konto: Wer sich registriert, bestimmt sie selbst und
 * könnte fremden Adressen sonst eigene Texte schicken lassen.
 */
import type { EmailContent, Locale } from './layout.ts';

export interface AuthEmailEvent {
  user: { email?: string; new_email?: string; user_metadata?: Record<string, unknown> };
  email_data: { token?: string; token_new?: string; email_action_type: string };
}

export interface AuthEmail {
  to: string;
  locale: Locale;
  content: EmailContent;
}

const CODE_TEXTS: Record<string, { de: [string, string]; en: [string, string] }> = {
  signup: {
    de: [
      'Bestätige deine E-Mail-Adresse',
      'Gib diesen Code ein, um dein Konto bei Hereinspaziert fertig anzulegen.',
    ],
    en: [
      'Confirm your email address',
      'Enter this code to finish creating your Hereinspaziert account.',
    ],
  },
  recovery: {
    de: ['Neues Passwort', 'Gib diesen Code ein, um ein neues Passwort zu wählen.'],
    en: ['New password', 'Enter this code to choose a new password.'],
  },
  email_change: {
    de: [
      'Neue E-Mail-Adresse',
      'Gib diesen Code ein, um die Änderung deiner E-Mail-Adresse zu bestätigen.',
    ],
    en: ['New email address', 'Enter this code to confirm the change of your email address.'],
  },
  other: {
    de: ['Dein Code', 'Gib diesen Code dort ein, wo du ihn angefordert hast.'],
    en: ['Your code', 'Enter this code where you requested it.'],
  },
};

const NOTICES: Record<string, { de: [string, string]; en: [string, string] }> = {
  password_changed_notification: {
    de: [
      'Dein Passwort wurde geändert',
      'Das Passwort für dein Konto bei Hereinspaziert ist gerade geändert worden.',
    ],
    en: [
      'Your password was changed',
      'The password for your Hereinspaziert account has just been changed.',
    ],
  },
  email_changed_notification: {
    de: [
      'Deine E-Mail-Adresse wurde geändert',
      'Dein Konto bei Hereinspaziert läuft ab jetzt unter einer anderen E-Mail-Adresse.',
    ],
    en: [
      'Your email address was changed',
      'Your Hereinspaziert account now uses a different email address.',
    ],
  },
};

function codeContent(action: string, code: string, locale: Locale): EmailContent {
  const [title, text] = (CODE_TEXTS[action] ?? CODE_TEXTS.other!)[locale];
  return {
    subject:
      locale === 'en'
        ? `${code} is your Hereinspaziert code`
        : `${code} ist dein Code für Hereinspaziert`,
    title,
    text: [text],
    code,
    after: [
      locale === 'en'
        ? 'Never share this code with anyone. We will not ask you for it. If you did not request it, you can ignore this email.'
        : 'Gib den Code an niemanden weiter. Auch wir fragen dich nie danach. Hast du ihn nicht angefordert, kannst du diese E-Mail ignorieren.',
    ],
  };
}

/** Welche Mails gehören zu diesem Ereignis? Leer = nichts zu verschicken. */
export function authEmails(event: AuthEmailEvent): AuthEmail[] {
  const { user, email_data: data } = event;
  const locale: Locale = user.user_metadata?.locale === 'en' ? 'en' : 'de';
  const action = data.email_action_type;
  const current = user.email ?? '';

  if (action.endsWith('_notification')) {
    const notice = NOTICES[action];
    if (!notice || !current) return [];
    const [title, text] = notice[locale];
    const warn =
      locale === 'en'
        ? 'If this was not you, reply to this email right away.'
        : 'Warst du das nicht? Dann antworte sofort auf diese E-Mail.';
    return [{ to: current, locale, content: { subject: title, title, text: [text, warn] } }];
  }

  if (action === 'email_change') {
    const next = user.new_email ?? '';
    const mail = (to: string, code: string) => ({
      to,
      locale,
      content: codeContent(action, code, locale),
    });
    // „Secure email change“: token gehört zur bisherigen, token_new zur neuen Adresse
    if (data.token && data.token_new) {
      return [
        ...(current ? [mail(current, data.token)] : []),
        ...(next ? [mail(next, data.token_new)] : []),
      ];
    }
    const code = data.token_new || data.token || '';
    return next && code ? [mail(next, code)] : [];
  }

  return current && data.token
    ? [{ to: current, locale, content: codeContent(action, data.token, locale) }]
    : [];
}

/** Höchstens so alt darf eine Anfrage sein (Schutz vor Wiederholung). */
const MAX_AGE_SECONDS = 300;

function fromBase64(value: string): Uint8Array<ArrayBuffer> {
  const binary = atob(value);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

/**
 * Prüft die Signatur nach „Standard Webhooks“: HMAC-SHA256 über
 * `<id>.<timestamp>.<body>`. Das Secret steht im Dashboard als `v1,whsec_<base64>`.
 */
export async function verifySignature(
  secret: string,
  headers: { get(name: string): string | null },
  body: string,
  now: Date = new Date(),
): Promise<boolean> {
  const id = headers.get('webhook-id');
  const timestamp = headers.get('webhook-timestamp');
  const signatures = headers.get('webhook-signature');
  const rawKey = secret
    .trim()
    .replace(/^v1,/, '')
    .replace(/^whsec_/, '');
  if (!id || !timestamp || !signatures || !rawKey) return false;
  if (
    !/^\d+$/.test(timestamp) ||
    Math.abs(now.getTime() / 1000 - Number(timestamp)) > MAX_AGE_SECONDS
  )
    return false;

  try {
    const key = await crypto.subtle.importKey(
      'raw',
      fromBase64(rawKey),
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['verify'],
    );
    const signed = new TextEncoder().encode(`${id}.${timestamp}.${body}`);
    for (const entry of signatures.split(' ')) {
      const [version, signature] = entry.split(',');
      if (version !== 'v1' || !signature) continue;
      if (await crypto.subtle.verify('HMAC', key, fromBase64(signature), signed)) return true;
    }
  } catch {
    // ungültiges Base64
  }
  return false;
}
