import type { Messages } from '@/lib/i18n/messages';

/** Fehler von Supabase Auth, soweit er hier gebraucht wird. */
export interface AuthErrorLike {
  code?: string | null;
  /** Nur bei `weak_password`: `length`, `characters` oder `pwned`. */
  reasons?: readonly string[];
}

/** So lange nach dem Code aus der E-Mail darf man das Passwort ohne das alte setzen. */
const EMAIL_CODE_VALID_SECONDS = 15 * 60;

/** Code aus der E-Mail, so wie man ihn kopiert oder abtippt: ohne Leerzeichen und Striche. */
export function cleanEmailCode(input: unknown): string {
  return typeof input === 'string' ? input.replace(/[\s-]+/g, '') : '';
}

/** Beim Anfordern eines Codes gibt es diese Fehler nur, wenn zu der Adresse ein Konto existiert. */
const ONLY_FOR_EXISTING_ACCOUNTS = [
  'over_email_send_rate_limit',
  'email_address_not_authorized',
  'email_address_invalid',
];

/**
 * Verrät dieser Fehler, dass es das Konto gibt? Bei unbekannten Adressen meldet Supabase immer
 * Erfolg. Wer solche Fehler anzeigt, macht abfragbar, wer hier registriert ist.
 */
export function revealsAccount(error: AuthErrorLike): boolean {
  return ONLY_FOR_EXISTING_ACCOUNTS.includes(error.code ?? '');
}

/** Text für Fehler, die am Feld für das neue Passwort stehen. Sonst `null`. */
export function newPasswordError(error: AuthErrorLike, t: Messages): string | null {
  const m = t.account.errors;
  if (error.code === 'same_password') return m.samePassword;
  if (error.code !== 'weak_password') return null;
  // Länge und Zeichen prüft das Formular schon selbst, übrig bleibt meist die Liste der Lecks.
  const onlyLeaked = error.reasons?.length === 1 && error.reasons[0] === 'pwned';
  return onlyLeaked ? m.leakedPassword : m.weakPassword;
}

/** Text für alles, was zu keinem Feld gehört. */
export function authFailure(error: AuthErrorLike, t: Messages): string {
  if (error.code === 'captcha_failed') return t.account.errors.captcha;
  return error.code === 'over_request_rate_limit' || error.code === 'over_email_send_rate_limit'
    ? t.account.errors.tooMany
    : t.account.errors.failed;
}

/** Text, wenn die Anmeldung scheitert. „Stimmt nicht“ nur, wenn der Server das auch gesagt hat. */
export function loginError(error: AuthErrorLike, t: Messages): string {
  if (error.code === 'invalid_credentials') return t.common.login.wrong;
  if (error.code === 'email_not_confirmed') return t.common.login.notConfirmed;
  return authFailure(error, t);
}

/**
 * Wurde die Sitzung gerade eben mit einem Code aus einer E-Mail geöffnet? Nur dann lässt sich ein
 * neues Passwort ohne das bisherige setzen. `amr` steht im Zugangstoken und nennt, wie und wann
 * sich jemand angemeldet hat.
 */
export function isFreshEmailSession(amr: unknown, nowMs: number): boolean {
  if (!Array.isArray(amr)) return false;
  return amr.some((entry: unknown) => {
    if (typeof entry !== 'object' || entry === null) return false;
    const { method, timestamp } = entry as { method?: unknown; timestamp?: unknown };
    if (method !== 'otp' && method !== 'recovery') return false;
    if (typeof timestamp !== 'number') return false;
    return nowMs / 1000 - timestamp <= EMAIL_CODE_VALID_SECONDS;
  });
}
