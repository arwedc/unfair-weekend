import { Star, Zap } from 'lucide-react';
import type { ReactNode } from 'react';
import type { OfferCategory } from '@repo/shared';
import { formatDiscount, formatPrice } from '@repo/shared/utils';
import type { Locale } from '@repo/shared/i18n';
import { CATEGORY_LOOK } from './category';

/** Ab diesem Rabatt zeigt die App einen Blitz im Etikett (`DiscountBand`). */
const MEGA_DISCOUNT_PERCENT = 50;

export interface AppOfferCardProps {
  locale: Locale;
  title: ReactNode;
  when: ReactNode;
  venue: ReactNode;
  category?: OfferCategory;
  dealPriceCents?: number | null;
  originalPriceCents?: number | null;
  /** Fertig berechneter Rabatt in Prozent, ohne Wert kein Etikett. */
  discount?: number | null;
  /** Adresse des Titelbilds. Ohne Bild zeigt die App Farbe und Emoji der Kategorie. */
  imageUrl?: string;
  /** Steht unten statt des Preises, solange er fehlt. */
  pricePlaceholder?: ReactNode;
  rating?: string;
  className?: string;
}

/**
 * Angebotskarte so, wie sie in der App aussieht (`apps/mobile/.../OfferCard.tsx`). Nur zum
 * Ansehen: für die Live-Vorschau im Formular und als Schmuck auf Login und Startseite.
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
  rating,
  className = '',
}: AppOfferCardProps) {
  const look = CATEGORY_LOOK[category];
  const price = (cents: number) => formatPrice(cents, { locale, omitZeroCents: true });
  return (
    <div
      className={`overflow-hidden rounded-card border border-border-subtle bg-surface-raised text-left text-text-primary ${className}`}
    >
      <div className={`@container relative grid aspect-16/10 place-items-center ${look.tint}`}>
        {imageUrl ? (
          // Bilder liegen in Supabase Storage, next/image bräuchte dafür extra Konfiguration.
          // eslint-disable-next-line @next/next/no-img-element
          <img src={imageUrl} alt="" className="absolute inset-0 size-full object-cover" />
        ) : (
          <span className="text-[max(4rem,24cqw)] leading-none">{look.emoji}</span>
        )}
        {discount ? (
          <span className="absolute bottom-3 left-3 inline-flex items-center gap-1 rounded-[12px] bg-accent-solid px-3 py-1.5 font-display text-[16px] font-extrabold leading-5 text-accent-on-solid">
            {discount >= MEGA_DISCOUNT_PERCENT ? (
              <Zap className="size-[15px] fill-current" strokeWidth={2} />
            ) : null}
            {formatDiscount(discount, locale)}
          </span>
        ) : null}
      </div>
      <div className="p-3.5">
        <p className="line-clamp-2 text-title3">{title}</p>
        <p className="mt-1 truncate text-subhead text-text-secondary">{when}</p>
        <p className="mt-0.5 flex items-center gap-1 text-subhead text-text-tertiary">
          {rating ? (
            <>
              <Star className="size-3.5 shrink-0 fill-gold-400 text-gold-400" />
              <span className="font-semibold text-text-primary">{rating}</span>
              <span>·</span>
            </>
          ) : null}
          <span className="truncate">{venue}</span>
        </p>
        <div className="mt-3 border-t border-dashed border-border-strong pt-2">
          {dealPriceCents !== null && dealPriceCents !== undefined ? (
            <p className="flex items-baseline gap-2">
              <span className="text-price">{price(dealPriceCents)}</span>
              {originalPriceCents ? (
                <s className="text-subhead text-text-tertiary">{price(originalPriceCents)}</s>
              ) : null}
            </p>
          ) : (
            <p className="text-price text-text-disabled">{pricePlaceholder}</p>
          )}
        </div>
      </div>
    </div>
  );
}
