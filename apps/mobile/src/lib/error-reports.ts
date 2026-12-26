/**
 * Absturzberichte an Sentry. Ohne EXPO_PUBLIC_SENTRY_DSN passiert nichts. Verschickt wird nur der
 * Absturz, ohne Angaben zur Person, so steht es in der Datenschutzerklärung.
 *
 * In Expo Go meldet Sentry nur Fehler aus dem JavaScript. Abstürze im nativen Teil kommen erst in
 * fertigen Builds dazu.
 */
import { scrubErrorReport } from '@repo/shared';
import * as Sentry from '@sentry/react-native';

import { env } from '@/lib/env';

/** Diese Teile von Sentry bleiben aus: Klicks und Aufrufe, Angaben zum Browser, Paketlisten. */
const UNWANTED = ['Breadcrumbs', 'HttpContext', 'ModulesLoader'];

/** Einmal beim Start, bevor die App etwas zeichnet. */
export function startErrorReports(): void {
  if (!env.sentryDsn) return;
  Sentry.init({
    dsn: env.sentryDsn,
    environment: env.sentryEnvironment,
    // Keine Besuche zählen, kein Verlauf, keine Meldung bei bloßem Ruckeln. `maxBreadcrumbs` gilt
    // auch für den nativen Teil, dort greift `beforeSend` nicht.
    enableAutoSessionTracking: false,
    enableAppHangTracking: false,
    sendClientReports: false,
    maxBreadcrumbs: 0,
    integrations: (defaults) => defaults.filter(({ name }) => !UNWANTED.includes(name)),
    beforeSend: (event) => scrubErrorReport(event),
  });
}

/** Meldet einen Fehler, den eine Fehlerseite abgefangen hat. Sentry sähe ihn sonst nicht. */
export function reportError(error: unknown): void {
  if (env.sentryDsn) Sentry.captureException(error);
}
