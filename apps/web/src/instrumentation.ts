import type { Instrumentation } from 'next';
import { SENTRY_DSN, sentryOptions } from '@/lib/monitoring/options';

/** Läuft einmal beim Start des Servers. Ohne DSN passiert nichts. */
export async function register(): Promise<void> {
  if (!SENTRY_DSN || process.env.NEXT_RUNTIME !== 'nodejs') return;
  const Sentry = await import('@sentry/nextjs');
  Sentry.init(sentryOptions);
}

export const onRequestError: Instrumentation.onRequestError = async (...args) => {
  if (!SENTRY_DSN || process.env.NEXT_RUNTIME !== 'nodejs') return;
  const Sentry = await import('@sentry/nextjs');
  Sentry.captureRequestError(...args);
};
