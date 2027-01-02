import type { Metadata } from 'next';
import { StartView } from '@/components/start/start-view';
import { getT } from '@/lib/i18n/locale';
import { loadDemo, loadStart } from '@/lib/launch/start';
import openPreview from './opengraph-offen.jpg';

/** Die Schlange gehört zum ersten Bild, deshalb wartet die Seite auf sie. */
export const instant = false;

const text = (value: unknown) => (typeof value === 'string' ? value : undefined);

/** Stand der Startseite. Beim Entwickeln auch erfunden: `/?demo=240&tage=42`. */
async function load(searchParams: PageProps<'/'>['searchParams']) {
  if (process.env.NODE_ENV === 'development') {
    const { demo, tage, start } = await searchParams;
    if (typeof demo === 'string') return loadDemo(demo, text(tage), text(start));
  }
  return loadStart();
}

export async function generateMetadata({ searchParams }: PageProps<'/'>): Promise<Metadata> {
  const [{ open }, { t }] = await Promise.all([load(searchParams), getT()]);
  const title = { absolute: `Hereinspaziert · ${t.start.metaTitle}` };
  const description = open ? t.start.open.metaDescription : t.start.metaDescription;
  const { src: url, width, height } = openPreview;
  // Vor dem Start gilt `opengraph-image.jpg` mit der Schlange vor dem Laden.
  const images = open ? { images: { url, width, height, alt: t.start.open.previewAlt } } : {};
  return {
    title,
    description,
    alternates: { canonical: '/' },
    openGraph: { title, description, type: 'website', ...images },
  };
}

export default async function StartPage({ searchParams }: PageProps<'/'>) {
  return <StartView start={await load(searchParams)} />;
}
