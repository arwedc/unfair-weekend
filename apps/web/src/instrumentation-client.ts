import { SENTRY_DSN, sentryOptions } from '@/lib/monitoring/options';

// Erst nach dem Start der Seite geladen und nur mit DSN. Ohne sie lädt der Browser das Paket nicht.
if (SENTRY_DSN) {
  void import('@sentry/nextjs').then((Sentry) => Sentry.init(sentryOptions)).catch(() => {});
}
