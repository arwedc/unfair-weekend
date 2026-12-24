import 'server-only';

/**
 * Öffentliche Adresse der Website ohne Schrägstrich am Ende, für Links, die von außen
 * zurückführen (Stripe, E-Mails). Im Betrieb Pflicht: Ein stiller Rückfall auf localhost
 * würde Partner nach der Einrichtung bei Stripe ins Leere schicken.
 */
export function siteUrl(): string {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim().replace(/\/+$/, '');
  if (configured) return configured;
  if (process.env.NODE_ENV === 'production') {
    throw new Error('NEXT_PUBLIC_SITE_URL fehlt. Bitte die Adresse der Website eintragen.');
  }
  return 'http://localhost:3000';
}
