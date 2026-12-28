/**
 * Zweiter Faktor (Code aus einer Authenticator-App) für Admins. Ob er nötig ist, entscheidet die
 * Datenbank hinter jeder Admin-Funktion (`private.is_admin`). Hier geht es nur ums Eingeben.
 */

import { NEXT_PARAM } from '@/lib/safe-redirect';

/** Auf diese Seite führt jede Admin-Seite, solange der zweite Faktor fehlt. */
export const SECOND_FACTOR_HREF = '/zweiter-faktor';

/** Dieselbe Seite mit dem Ziel danach. */
export const secondFactorUrl = (next: string): string =>
  `${SECOND_FACTOR_HREF}?${NEXT_PARAM}=${encodeURIComponent(next)}`;

export const DEVICE_NAME_MAX = 60;

/** Sechs Ziffern, so wie man sie abtippt oder einfügt: auch „123 456“. Sonst `null`. */
export function cleanFactorCode(input: unknown): string | null {
  const code = typeof input === 'string' ? input.replace(/[\s-]+/g, '') : '';
  return /^\d{6}$/.test(code) ? code : null;
}

export type CodeCheck = 'ok' | 'wrong' | 'tooMany' | 'failed';

/** Was von `supabase.auth.mfa` gebraucht wird. */
interface MfaApi {
  challengeAndVerify: (params: { factorId: string; code: string }) => Promise<{
    error: { code?: string | null } | null;
  }>;
}

/**
 * Passt der Code zu einem der Geräte? Wer zwei eingerichtet hat, soll nicht erst auswählen müssen,
 * welches er gerade in der Hand hält. Bei Erfolg gilt die Sitzung als mit zweitem Faktor angemeldet.
 */
export async function checkFactorCode(
  mfa: MfaApi,
  deviceIds: readonly string[],
  code: string,
): Promise<CodeCheck> {
  let result: CodeCheck = deviceIds.length > 0 ? 'wrong' : 'failed';
  for (const factorId of deviceIds) {
    const { error } = await mfa.challengeAndVerify({ factorId, code });
    if (!error) return 'ok';
    if (error.code === 'over_request_rate_limit') return 'tooMany';
    if (error.code !== 'mfa_verification_failed') result = 'failed';
  }
  return result;
}
