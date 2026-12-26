/**
 * Bot-Schutz mit Cloudflare Turnstile. Das Ergebnis prüft Supabase Auth selbst, deshalb gibt es
 * hier kein Geheimnis. Ohne Schlüssel (Standard) ist der Schutz aus.
 *
 * Reihenfolge beim Einschalten: docs/BOT-SCHUTZ.md. Supabase verlangt das Ergebnis dann bei jeder
 * Anmeldung im Projekt, in App und Website.
 */
export const TURNSTILE_SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim() ?? '';

export const CAPTCHA_FIELD = 'captcha';

/** Fürs Weiterreichen an Supabase: `options: { ...captchaOptions(formData) }`. */
export function captchaOptions(formData: FormData): { captchaToken?: string } {
  const token = formData.get(CAPTCHA_FIELD);
  return typeof token === 'string' && token !== '' ? { captchaToken: token } : {};
}
