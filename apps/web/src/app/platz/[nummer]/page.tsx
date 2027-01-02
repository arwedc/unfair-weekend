import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { StartView } from '@/components/start/start-view';
import { getT } from '@/lib/i18n/locale';
import { loadStart } from '@/lib/launch/start';
import { readPlaceNumber } from '@/lib/waitlist/number';
import { getWaiter } from '@/lib/waitlist/queries';

export const instant = false;

export async function generateMetadata({
  params,
}: PageProps<'/platz/[nummer]'>): Promise<Metadata> {
  const [{ nummer }, { t }] = await Promise.all([params, getT()]);
  const number = readPlaceNumber(nummer);
  const title = {
    absolute: number ? `${t.start.ticket.invited(number)} · Hereinspaziert` : 'Hereinspaziert',
  };
  const description = t.start.metaDescription;
  return {
    title,
    description,
    alternates: { canonical: '/' },
    // Tausend fast gleiche Seiten gehören nicht in die Suche, dort steht nur die Startseite.
    robots: { index: false },
    openGraph: { title, description, type: 'website' },
  };
}

/**
 * Einladung „Nr. 42 hält dir einen Platz frei“: die Startseite mit offenem Automaten. Hat der Laden
 * auf, steht niemand mehr an, dann geht es gleich hinein.
 */
export default async function InvitePage({ params }: PageProps<'/platz/[nummer]'>) {
  const number = readPlaceNumber((await params).nummer);
  if (!number) redirect('/');
  const [start, invitedBy] = await Promise.all([loadStart(), getWaiter(number)]);
  if (start.open) redirect('/');
  // Den Platz gibt es nicht mehr: Anstellen kann man sich trotzdem.
  if (!invitedBy) redirect('/#anstellen');
  return <StartView start={start} invitedBy={invitedBy} />;
}
