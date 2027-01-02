import type { Metadata } from 'next';
import { Categories } from '@/components/home/categories';
import { Faq } from '@/components/home/faq';
import { Features } from '@/components/home/features';
import { Hero } from '@/components/home/hero';
import { HowItWorks } from '@/components/home/how-it-works';
import { Closing, SiteFooter, SiteHeader } from '@/components/home/site-chrome';
import { getT } from '@/lib/i18n/locale';

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  const title = { absolute: `Hereinspaziert · ${t.home.metaTitle}` };
  const description = t.home.metaDescription;
  return {
    title,
    description,
    alternates: { canonical: '/partner' },
    openGraph: { title, description, type: 'website' },
  };
}

/**
 * Startseite für Unternehmen: erklärt, was Hereinspaziert ist und wie man mitmacht. Wer schon
 * angemeldet ist, landet durch `proxy.ts` direkt in seinem Bereich.
 */
export default async function HomePage() {
  const i18n = await getT();
  const { t } = i18n;
  return (
    <div className="bg-surface-default">
      <a
        href="#inhalt"
        className="btn sr-only bg-ink text-text-inverse focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50"
      >
        {t.shell.skip}
      </a>
      <SiteHeader t={t} />
      <main id="inhalt" tabIndex={-1} className="overflow-x-clip focus:outline-none">
        <Hero i18n={i18n} />
        <div className="mx-auto max-w-7xl space-y-20 px-4 pb-20 sm:px-8 sm:pb-28 lg:space-y-32">
          <HowItWorks i18n={i18n} />
          <Features t={t} />
          <Categories i18n={i18n} texts={t.home} />
          <Faq texts={t.home.faq} />
          <Closing t={t} />
        </div>
      </main>
      <SiteFooter t={t} />
    </div>
  );
}
