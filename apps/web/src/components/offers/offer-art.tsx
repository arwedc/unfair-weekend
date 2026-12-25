import type { ReactNode } from 'react';
import type { getT } from '@/lib/i18n/locale';
import { AppOfferCard } from './app-card';

type I18n = Awaited<ReturnType<typeof getT>>;

/**
 * Zwei gekippte Karten aus der App als Bild neben Begrüßung, Login und Startseite. Die Angebote
 * sind Beispiele, deshalb für Screenreader unsichtbar. Größe und Platz bestimmt `className`, dort
 * gehört auch `relative` oder `absolute` hinein.
 */
export function OfferArt({
  i18n,
  className = '',
  children,
}: {
  i18n: I18n;
  className?: string;
  /** Kleine Aufkleber über den Karten. */
  children?: ReactNode;
}) {
  const { locale, t } = i18n;
  const { first, second } = t.home.samples;
  return (
    <div aria-hidden className={`pointer-events-none select-none ${className}`}>
      <AppOfferCard
        locale={locale}
        category="kreativ_workshops"
        {...second}
        rating={locale === 'de' ? '4,9' : '4.9'}
        dealPriceCents={2400}
        originalPriceCents={4000}
        discount={40}
        className="absolute right-0 top-[9%] w-[62%] rotate-[8deg]"
      />
      <AppOfferCard
        locale={locale}
        category="kochen_essen"
        {...first}
        rating={locale === 'de' ? '4,8' : '4.8'}
        dealPriceCents={3900}
        originalPriceCents={6000}
        discount={35}
        className="absolute left-0 top-[22%] w-[66%] -rotate-[5deg]"
      />
      {children}
    </div>
  );
}
