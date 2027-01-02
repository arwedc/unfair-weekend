'use client';

import { QrArt } from '@/components/checkin/code-art';
import { PriceTag } from '@/components/offers/price-tag';
import { buttonClass } from '@/components/ui';
import { useT } from '@/lib/i18n/context';
import type { View } from '@/lib/evening/walk';
import { units } from './scenery';

/** Linke Kante der Karte. Auf schmalen Handys rückt sie nach links, damit sie ins Bild passt. */
const LEFT = `min(${units(200)}, 100cqw - var(--card) - 0.5rem)`;
/** Dort hält die Figur ihr Handy, wenn sie aufgestanden ist, von der linken unteren Ecke aus. */
const PHONE = `${units(118)} calc(100% + ${units(46)})`;
/** Im Liegen hält sie es hier. Der Zipfel zeigt darauf. */
const TIP = `calc(${units(168)} - ${LEFT})`;

/**
 * Was gerade auf dem Handy der Figur steht: erst das Angebot, nach dem Tippen dreht es sich zum
 * Code um, und der verschwindet im Handy, sobald sie losläuft.
 */
export function OfferCard({ side, onGet }: { side: View['card']; onGet: () => void }) {
  const { locale, t } = useT();
  const m = t.start.how.offer;
  return (
    <div
      className={`absolute bottom-[calc(176*var(--u))] z-10 w-(--card) [--card:13.25rem] [perspective:50rem] @max-[21.5rem]:[--card:11.75rem] @max-[20rem]:bottom-[calc(176*var(--u)+1.625rem)] motion-safe:transition-[scale,opacity,visibility] ${
        side === 'away' ? 'invisible scale-[0.08] opacity-0 duration-300 ease-in' : 'duration-300'
      }`}
      style={{
        left: LEFT,
        transformOrigin: PHONE,
      }}
    >
      <div
        className={`relative [transform-style:preserve-3d] motion-safe:transition-transform motion-safe:duration-500 ${
          side === 'offer' ? '' : '[transform:rotateY(180deg)]'
        }`}
      >
        <div
          inert={side !== 'offer'}
          className="rounded-xl rounded-tr-arc-sm bg-surface-default px-3.5 pb-3.5 pt-3 text-text-primary @max-[21.5rem]:px-3 [backface-visibility:hidden]"
        >
          <p className="text-title3">{m.title}</p>
          <p className="text-footnote text-text-secondary">{m.when}</p>
          <PriceTag
            locale={locale}
            dealPriceCents={3900}
            originalPriceCents={6500}
            discount={40}
            className="mt-2"
          />
          <button type="button" onClick={onGet} className={buttonClass('primary', 'mt-2.5 w-full')}>
            {m.get}
          </button>
          {/* Zipfel zum Handy der Figur */}
          <svg
            aria-hidden
            viewBox="0 0 76 40"
            className="absolute top-[calc(100%-1px)] h-10 w-[4.75rem] fill-surface-default"
            style={{ left: TIP }}
          >
            <path d="M50 0h26C58 6 32 20 4 38 20 24 38 12 50 0z" />
          </svg>
        </div>
        <div
          aria-hidden
          className="absolute inset-x-0 top-0 flex h-[8.5rem] items-center gap-3 rounded-xl rounded-tl-arc-sm bg-surface-default px-4 @max-[21.5rem]:gap-2 @max-[21.5rem]:px-3 text-text-primary [backface-visibility:hidden] [transform:rotateY(180deg)]"
        >
          <QrArt className="w-[5.25rem] shrink-0" />
          <span>
            <span className="block text-footnote font-semibold">{m.code}</span>
            <span className="mt-1 block font-display text-[1.375rem] font-black leading-[1.05] tracking-[0.04em]">
              K7Q
              <br />
              4MX
            </span>
          </span>
        </div>
      </div>
    </div>
  );
}
