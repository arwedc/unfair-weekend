'use client';

import Link from 'next/link';
import { STORAGE_BUCKETS } from '@repo/shared';
import { formatDay, formatTimeRange, storageImageUrl } from '@repo/shared/utils';
import { useT } from '@/lib/i18n/context';
import { berlinLocalToUtc } from '@/lib/offers/berlin-time';
import { SUPABASE_URL } from '@/lib/supabase/env';
import { AppOfferCard } from './app-card';
import type { OfferCategory, OfferType } from './form-parts';

export interface PreviewVenue {
  name: string;
  /** Titelbild des Standorts im Storage. Es gilt für alle seine Angebote. */
  image?: string;
}

/** Beim Tippen steht im Jahr kurz „0002“. Solche Werte noch nicht anzeigen. */
export function isPlausibleInput(value: string): boolean {
  return value.startsWith('20');
}

/** Live-Vorschau: die Karte, wie sie nach dem Veröffentlichen in der App steht. */
export function OfferPreview({
  title,
  category,
  type,
  startsAt,
  endsAt,
  originalCents,
  dealCents,
  discount,
  venue,
}: {
  title: string;
  category: string;
  type: OfferType;
  startsAt: string;
  endsAt: string;
  originalCents: number | null;
  dealCents: number | null;
  discount: number | null;
  venue: PreviewVenue;
}) {
  const { t, locale } = useT();
  const m = t.offers.form.preview;
  const start = isPlausibleInput(startsAt) ? berlinLocalToUtc(startsAt) : null;
  const end = isPlausibleInput(endsAt) ? berlinLocalToUtc(endsAt) : null;
  const when =
    type === 'einzeltermin'
      ? start && end && formatTimeRange(start, end, undefined, locale)
      : end && m.until(formatDay(end, undefined, locale));
  const missing = (text: string) => <span className="text-text-disabled">{text}</span>;

  return (
    <section aria-labelledby="vorschau">
      <h2 id="vorschau" className="mb-3 text-subhead font-semibold text-text-secondary">
        {m.title}
      </h2>
      <AppOfferCard
        locale={locale}
        title={title.trim() || missing(m.titleMissing)}
        when={
          when ? (
            <span className="inline-block first-letter:uppercase">{when}</span>
          ) : (
            missing(m.whenMissing)
          )
        }
        venue={venue.name}
        category={(category || undefined) as OfferCategory | undefined}
        originalPriceCents={originalCents}
        dealPriceCents={dealCents}
        discount={discount}
        pricePlaceholder={m.priceMissing}
        imageUrl={
          venue.image
            ? storageImageUrl(SUPABASE_URL, STORAGE_BUCKETS.offerImages, venue.image)
            : undefined
        }
      />
      <p className="mt-3 text-footnote text-text-tertiary">
        {venue.image ? (
          m.images
        ) : (
          <>
            {m.noImages}{' '}
            <Link href="/profil#bilder" className="font-semibold text-text-link hover:underline">
              {m.noImagesLink}
            </Link>
          </>
        )}
      </p>
    </section>
  );
}
