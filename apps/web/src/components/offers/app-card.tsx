import { Heart } from 'lucide-react';
import type { ReactNode } from 'react';
import type { OfferCategory } from '@repo/shared';
import type { Locale } from '@repo/shared/i18n';
import { Figure } from '@/components/figures/figure';
import { CATEGORY_LOOK } from './category';
import { PriceTag } from './price-tag';

interface AppOfferCardProps {
  locale: Locale;
  title: ReactNode;
  when: ReactNode;
  venue: ReactNode;
  category?: OfferCategory;
  dealPriceCents?: number | null;
  originalPriceCents?: number | null;
  /** Fertig berechneter Rabatt in Prozent, ohne Wert fehlt er im Preisschild. */
  discount?: number | null;
  /** Adresse des Titelbilds. Ohne Bild zeigt die App die Figur der Kategorie. */
  imageUrl?: string;
  /** Steht im Preisschild, solange der Preis fehlt. */
  pricePlaceholder?: ReactNode;
}

/**
 * Angebotskarte so, wie sie in der App aussieht (`apps/mobile/.../OfferCard.tsx`): Foto mit Bogen,
 * Herz in der freien Ecke, Preisschild über der unteren Kante. Nur zum Ansehen.
 */
export function AppOfferCard({
  locale,
  title,
  when,
  venue,
  category = 'sonstiges',
  dealPriceCents,
  originalPriceCents,
  discount,
  imageUrl,
  pricePlaceholder,
}: AppOfferCardProps) {
  const { figure, block } = CATEGORY_LOOK[category];
  return (
    <div className="text-left text-text-primary">
      <div className="relative">
        <div
          className={`flex aspect-4/3 items-end justify-center overflow-hidden rounded-xl rounded-tr-arc-lg ${block}`}
        >
          {imageUrl ? (
            // Bilder liegen in Supabase Storage, next/image bräuchte dafür extra Konfiguration.
            // eslint-disable-next-line @next/next/no-img-element
            <img src={imageUrl} alt="" className="size-full object-cover" />
          ) : (
            <Figure figure={figure} className="w-[62%]" />
          )}
        </div>
        <Heart
          aria-hidden
          className="absolute -right-0.5 -top-0.5 size-6 text-text-primary"
          strokeWidth={2.25}
        />
        <span className="absolute -bottom-3 left-4">
          {dealPriceCents !== null && dealPriceCents !== undefined ? (
            <PriceTag
              locale={locale}
              dealPriceCents={dealPriceCents}
              originalPriceCents={originalPriceCents}
              discount={discount}
            />
          ) : (
            <span className="inline-flex h-[38px] items-center rounded-md bg-sand-100 px-3 text-subhead font-semibold text-text-secondary">
              {pricePlaceholder}
            </span>
          )}
        </span>
      </div>
      <p className="mt-6 line-clamp-2 text-title3">{title}</p>
      <p className="mt-0.5 truncate text-subhead text-text-secondary">{when}</p>
      <p className="mt-0.5 truncate text-subhead text-text-tertiary">{venue}</p>
    </div>
  );
}
