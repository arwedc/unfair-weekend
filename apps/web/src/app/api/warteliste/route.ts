import { connection } from 'next/server';
import { getWaitlist } from '@/lib/waitlist/queries';

/**
 * Stand der Warteliste für die offene Startseite, sie fragt alle paar Sekunden nach. Öffentlich und
 * für alle gleich, darf also in Zwischenspeichern liegen.
 */
export async function GET(): Promise<Response> {
  await connection();
  const waitlist = await getWaitlist();
  return Response.json(waitlist, {
    status: waitlist ? 200 : 503,
    headers: {
      'Cache-Control': waitlist
        ? 'public, max-age=0, s-maxage=15, stale-while-revalidate=60'
        : 'no-store',
    },
  });
}
