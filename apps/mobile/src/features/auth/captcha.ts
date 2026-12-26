/**
 * Bot-Schutz mit Cloudflare Turnstile. Das läuft nur auf Webseiten: `CaptchaCheck` öffnet dafür
 * unsichtbar die Seite /sicherheitspruefung der Website. Das Ergebnis prüft Supabase selbst.
 *
 * Aus, solange EXPO_PUBLIC_CAPTCHA leer ist. Reihenfolge beim Einschalten: docs/BOT-SCHUTZ.md.
 */
import { env } from '@/lib/env';

import type { CaptchaResult } from './captcha-logic';

type Check = () => Promise<CaptchaResult>;

let check: Check | null = null;

/** `CaptchaCheck` meldet sich hier an, solange sein Bildschirm offen ist. Zurück kommt das Abmelden. */
export function provideCaptcha(next: Check): () => void {
  check = next;
  return () => {
    if (check === next) check = null;
  };
}

/** Führt die Prüfung aus. `null` heißt: Der Bot-Schutz ist aus. */
export async function runCaptcha(): Promise<CaptchaResult | null> {
  if (!env.captchaPage) return null;
  if (!check) throw new Error('Auf diesem Bildschirm fehlt <CaptchaCheck />.');
  return check();
}
