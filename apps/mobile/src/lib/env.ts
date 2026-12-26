/**
 * Öffentliche Konfiguration aus apps/mobile/.env (EXPO_PUBLIC_…).
 * Expo ersetzt process.env.EXPO_PUBLIC_* beim Bauen. Deshalb jede Variable direkt ansprechen,
 * nicht über process.env[name].
 */

const DEFAULT_MAP_STYLE_URL = 'https://tiles.openfreemap.org/styles/positron';

function required(name: string, value: string | undefined): string {
  if (!value) {
    throw new Error(
      `${name} fehlt. Lege apps/mobile/.env nach der Vorlage .env.example an und starte Expo neu.`,
    );
  }
  return value;
}

/** Schalter: „1“, „true“ oder „ja“ schalten ein, alles andere (auch leer) aus. */
function flag(value: string | undefined): boolean {
  return ['1', 'true', 'ja'].includes((value ?? '').trim().toLowerCase());
}

const webUrl = (process.env.EXPO_PUBLIC_WEB_URL ?? '').trim().replace(/\/+$/, '');

export const env = {
  supabaseUrl: required('EXPO_PUBLIC_SUPABASE_URL', process.env.EXPO_PUBLIC_SUPABASE_URL),
  supabasePublishableKey: required(
    'EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY',
    process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  ),
  mapStyleUrl: process.env.EXPO_PUBLIC_MAP_STYLE_URL || DEFAULT_MAP_STYLE_URL,
  /**
   * Publishable Key von Stripe (pk_test_… bzw. pk_live_…). Optional: Ohne ihn kann die App
   * nicht bezahlen und zeigt das an, solange das Flag payments_enabled an ist.
   */
  stripePublishableKey: process.env.EXPO_PUBLIC_STRIPE_PUBLISHABLE_KEY || null,
  /**
   * Adresse der Partner-Website, ohne Slash am Ende. Der QR-Code enthält dann einen Link
   * auf deren Einlöse-Seite. Leer = der QR-Code enthält nur den Token.
   */
  webUrl: webUrl || null,
  /**
   * Seite der Website, auf der der Bot-Schutz läuft (`features/auth/captcha.ts`). `null` = aus.
   */
  captchaPage: flag(process.env.EXPO_PUBLIC_CAPTCHA)
    ? `${required('EXPO_PUBLIC_WEB_URL', webUrl)}/sicherheitspruefung`
    : null,
  /** Ziel der Absturzberichte (`lib/error-reports.ts`). Leer = es wird nichts verschickt. */
  sentryDsn: (process.env.EXPO_PUBLIC_SENTRY_DSN ?? '').trim() || null,
  sentryEnvironment: (process.env.EXPO_PUBLIC_SENTRY_ENVIRONMENT ?? '').trim() || 'entwicklung',
  /** Betreiber als JSON für Impressum und Datenschutz, siehe docs/RECHTSTEXTE.md. */
  operator: process.env.EXPO_PUBLIC_OPERATOR,
  /** Postfach für Fragen und Meldungen von Nutzern. Leer = die App bietet keinen Kontakt an. */
  contactEmail: (process.env.EXPO_PUBLIC_CONTACT_EMAIL ?? '').trim() || null,
  /**
   * E-Mail/Passwort ist immer verfügbar. Diese Schalter aktivieren optionale E-Mail-OTP-
   * oder OAuth-Methoden, sobald sie im Supabase-Projekt eingerichtet sind.
   */
  auth: {
    emailOtp: flag(process.env.EXPO_PUBLIC_AUTH_EMAIL_OTP),
    apple: flag(process.env.EXPO_PUBLIC_AUTH_APPLE),
    google: flag(process.env.EXPO_PUBLIC_AUTH_GOOGLE),
  },
} as const;
