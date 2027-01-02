import { ArrowRight } from 'lucide-react';
import type { Ref } from 'react';
import { discountPercent } from '@repo/shared/utils';
import { PriceTag } from '@/components/offers/price-tag';
import { buttonClass } from '@/components/ui';
import { useT } from '@/lib/i18n/context';
import { EXAMPLES, type RoomName } from '@/lib/visit/rooms';
import { WALLS } from './rooms';
import styles from './visit.module.css';

/** Was oben im Raum steht: ein Gefühl, das Angebot dazu und wie es weitergeht. */
export function Inside({
  ref,
  room,
  own,
  onJoin,
  onLeave,
}: {
  /** Die Überschrift, sie bekommt beim Hineingehen den Fokus. */
  ref: Ref<HTMLHeadingElement>;
  room: RoomName;
  /** Hat schon einen Platz in der Schlange. */
  own: boolean;
  onJoin: () => void;
  onLeave: () => void;
}) {
  const { locale, t } = useT();
  const m = t.start.visit;
  const { title, course } = m.rooms[room];
  const { time, dealPriceCents, originalPriceCents } = EXAMPLES[room];
  const dark = WALLS[room].dark;
  return (
    <div
      role="group"
      aria-labelledby="drinnen"
      className={`absolute inset-x-[6.5%] top-[6%] ${dark ? 'text-text-inverse' : 'text-ink'} ${styles.text}`}
    >
      <h2
        ref={ref}
        id="drinnen"
        tabIndex={-1}
        className="max-w-[85%] font-display text-[clamp(1.5rem,6.6cqw,2.375rem)] font-black leading-[1.04] tracking-[-0.03em] outline-none"
      >
        {title}
      </h2>
      <p className="mt-2 text-callout font-semibold">
        {course}, {m.when(time)}
      </p>
      <p className="mt-2 flex items-center gap-3 text-footnote">
        <PriceTag
          locale={locale}
          dealPriceCents={dealPriceCents}
          originalPriceCents={originalPriceCents}
          discount={discountPercent(originalPriceCents, dealPriceCents)}
          originalLabel={m.before}
          sticker
          className="shrink-0"
        />
        {m.example}
      </p>
      <div className="mt-3.5 flex flex-wrap items-center gap-x-3 lg:mt-4 lg:gap-x-4">
        {own ? null : (
          <button
            type="button"
            onClick={onJoin}
            className={buttonClass(
              dark ? 'secondary' : 'primary',
              `max-sm:px-4 ${dark ? '!border-transparent' : ''}`,
            )}
          >
            {m.join}
            <ArrowRight aria-hidden />
          </button>
        )}
        <button
          type="button"
          onClick={onLeave}
          className="min-h-11 text-callout font-semibold underline decoration-2 underline-offset-4 hover:decoration-4"
        >
          {m.back}
        </button>
      </div>
    </div>
  );
}
