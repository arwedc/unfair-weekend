import type { Metadata } from 'next';
import { StartView } from '@/components/start/start-view';
import { StructuredData } from '@/components/start/structured-data';
import { getT } from '@/lib/i18n/locale';
import { demoWaitlist } from '@/lib/waitlist/demo';
import { getWaitlist, requestTime } from '@/lib/waitlist/queries';

/** Die Schlange gehört zum ersten Bild, deshalb wartet die Seite auf sie. */
export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  const title = { absolute: `Kiepn · ${t.start.metaTitle}` };
  const description = t.start.metaDescription;
  return {
    title,
    description,
    alternates: { canonical: '/' },
    openGraph: { title, description, type: 'website' },
  };
}

/** Schlange und Uhrzeit für das erste Bild. Beim Entwickeln auch erfunden: `/?demo=240&tage=42`. */
async function loadStart({ demo, tage }: { demo?: unknown; tage?: unknown }) {
  const now = await requestTime();
  if (process.env.NODE_ENV === 'development' && typeof demo === 'string') {
    const days = tage === undefined ? 42 : Number(tage) || null;
    return { now, isDemo: true, waitlist: demoWaitlist(Number(demo) || 0, now, days) };
  }
  return { now, isDemo: false, waitlist: await getWaitlist() };
}

export default async function StartPage({ searchParams }: PageProps<'/'>) {
  const [{ now, isDemo, waitlist }, { t }] = await Promise.all([
    searchParams.then(loadStart),
    getT(),
  ]);
  return (
    <>
      <StructuredData t={t} />
      <StartView waitlist={waitlist} serverNow={now} demo={isDemo} />
    </>
  );
}
