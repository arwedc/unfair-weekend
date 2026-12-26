import { SENTRY_DSN } from './options';

/**
 * Meldet einen Fehler, den eine Fehlerseite abgefangen hat. React reicht ihn dann nicht mehr an
 * den Browser weiter, Sentry sähe ihn also nicht von selbst.
 */
export function reportError(error: unknown): void {
  console.error(error);
  // Fehler vom Server tragen eine Kennung und sind dort schon gemeldet (`instrumentation.ts`)
  if (!SENTRY_DSN || (typeof error === 'object' && error !== null && 'digest' in error)) return;
  void import('@sentry/nextjs').then((Sentry) => Sentry.captureException(error)).catch(() => {});
}
