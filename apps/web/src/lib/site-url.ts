import 'server-only';
import { headers } from 'next/headers';

const configured = () => process.env.NEXT_PUBLIC_SITE_URL?.trim().replace(/\/+$/, '');

/**
 * Öffentliche Adresse der Website ohne Schrägstrich am Ende, für Links, die von außen
 * zurückführen (Stripe, E-Mails). Im Betrieb Pflicht: Ein stiller Rückfall auf localhost
 * würde Partner nach der Einrichtung bei Stripe ins Leere schicken.
 */
export function siteUrl(): string {
  const site = configured();
  if (site) return site;
  if (process.env.NODE_ENV === 'production') {
    throw new Error('NEXT_PUBLIC_SITE_URL fehlt. Bitte die Adresse der Website eintragen.');
  }
  return 'http://localhost:3000';
}

/**
 * Dieselbe Adresse für öffentliche Seiten, etwa für den QR-Code auf der Startseite. An einer
 * vergessenen Einstellung soll dort nichts scheitern: Ohne sie gilt die Adresse, unter der die
 * Seite gerade aufgerufen wird.
 */
export async function publicSiteUrl(): Promise<string> {
  const site = configured();
  if (site) return site;
  const request = await headers();
  const protocol = request.get('x-forwarded-proto')?.split(',')[0] ?? 'https';
  return `${protocol}://${request.get('host') ?? 'localhost:3000'}`;
}
