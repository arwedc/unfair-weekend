'use client';

import { RotateCcw } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { OFFER_CATEGORIES, type OfferCategory } from '@repo/shared';
import { useT } from '@/lib/i18n/context';
import type { AppStores } from '@/lib/launch/stores';
import { BASKET_SPOTS, DROP, GOOD_BOX } from '@/lib/queue/basket';
import { bounce, cheer, greet, startle } from '@/lib/queue/moves';
import { GRIP_ORIGIN, useToss } from '@/lib/queue/use-toss';
import { Person } from '../person';
import { SpeechBubble } from '../speech-bubble';
import { AppLink } from './store-buttons';

/** So oft winkt die Figur herüber, solange die Kiepe leer ist. */
const GREETINGS = 4;

/** Bretter links im Fenster, `--good` ist die Höhe einer Ware. Am Handy drei, sonst zwei. */
const SHELVES =
  'absolute inset-y-0 left-1 grid w-[48%] content-evenly [--good:clamp(2.875rem,15cqw,3.875rem)] sm:left-3 sm:w-[55%] sm:[--good:clamp(4rem,15cqw,5.5rem)]';

/**
 * Schaufenster zum Mitspielen: Man wirft der Figur Waren aus dem Regal in die Kiepe. Ein Tipp auf
 * die Ware genügt, und noch einer auf ihren leeren Platz holt sie zurück.
 */
export function BasketWindow({
  figure,
  stores,
  className = '',
}: {
  figure: string;
  stores: AppStores;
  className?: string;
}) {
  const { t, labels } = useT();
  const m = t.start.open.basket;
  const pane = useRef<HTMLDivElement>(null);
  const model = useRef<HTMLDivElement>(null);
  const buttons = useRef(new Map<OfferCategory, HTMLButtonElement>());
  const [packed, setPacked] = useState<readonly OfferCategory[]>([]);
  const [line, setLine] = useState(m.hint);
  const full = packed.length === OFFER_CATEGORIES.length;

  const { handle, putBack } = useToss<OfferCategory>({
    pane,
    landing(category) {
      const person = model.current?.getBoundingClientRect();
      const shelf = pane.current?.querySelector('[data-shelf]')?.getBoundingClientRect();
      const spot = BASKET_SPOTS[OFFER_CATEGORIES.indexOf(category)];
      if (!person || !shelf || !spot) return null;
      const unit = person.height / 320;
      return {
        x: person.left + spot.x * unit,
        y: person.top + (spot.y - DROP) * unit,
        angle: spot.angle,
        scale: (spot.scale * unit * GOOD_BOX.height) / shelf.height,
      };
    },
    reach: () => (model.current?.offsetHeight ?? 0) * 0.3,
    onCatch(category) {
      const next = packed.includes(category) ? packed : [...packed, category];
      setPacked(next);
      setLine(next.length === OFFER_CATEGORIES.length ? m.full : m.lines[category]);
      if (model.current) bounce(model.current, 0.4);
    },
    onMiss() {
      setLine(m.missed[Math.floor(Math.random() * m.missed.length)] ?? m.hint);
      if (model.current) startle(model.current);
    },
    onBack(category) {
      setPacked((goods) => goods.filter((good) => good !== category));
      setLine(m.out);
    },
  });

  useEffect(() => {
    if (full && model.current) cheer(model.current, 380);
  }, [full]);

  const empty = packed.length === 0;
  useEffect(() => {
    if (!empty) return;
    let left = GREETINGS;
    const timer = setInterval(() => {
      if (document.hidden || !model.current) return;
      greet(model.current);
      left -= 1;
      if (left === 0) clearInterval(timer);
    }, 5200);
    return () => clearInterval(timer);
  }, [empty]);

  return (
    <div className={`relative ${className}`}>
      <div ref={pane} className="absolute inset-0 overflow-hidden rounded-t-lg bg-block-cream">
        <span
          aria-hidden
          className="absolute -right-[24%] bottom-0 aspect-square h-[64%] rounded-full bg-block-sky sm:-right-[7%] sm:h-[76%]"
        />
        <span aria-hidden className="absolute inset-x-0 bottom-0 h-[8%] bg-sand-200" />
        <div role="group" aria-label={m.label} className={`${SHELVES} grid-cols-2 sm:grid-cols-3`}>
          {OFFER_CATEGORIES.map((category) => (
            <Shelf
              key={category}
              category={category}
              label={labels.offerCategory[category]}
              packed={packed.includes(category)}
              cleared={full}
              handle={handle}
              ref={(button) => {
                if (button) buttons.current.set(category, button);
                return () => void buttons.current.delete(category);
              }}
            />
          ))}
        </div>
        <div
          ref={model}
          aria-hidden
          className="absolute bottom-[4%] right-[3%] aspect-[3/8] h-[74%] sm:right-[7%]"
        >
          <Person
            figure={figure}
            packed={OFFER_CATEGORIES.map((good) => (packed.includes(good) ? good : null))}
            dropping
            className="h-full"
          />
        </div>
      </div>
      <SpeechBubble
        key={line}
        tail={62}
        className={`pointer-events-none absolute bottom-[83%] right-1 w-max bg-surface-default text-[0.9375rem] [--bubble:var(--color-surface-default)] motion-safe:animate-pop @max-[19rem]:bottom-[91%] @max-[19rem]:max-w-22 @max-[19rem]:text-[0.8125rem] lg:right-2 lg:max-w-36 lg:text-title3 ${
          full ? 'max-w-34' : 'max-w-25'
        }`}
      >
        {line}
      </SpeechBubble>
      {full ? (
        <div className={`${SHELVES} motion-safe:animate-rise`}>
          {/* Die Knöpfe stehen auf den Brettern wie vorher die Waren. Das oberste bleibt am Handy
              frei, dort hängt die Sprechblase. */}
          <div aria-hidden className="h-[calc(var(--good)+0.375rem)] sm:hidden" />
          <div className="flex h-[calc(var(--good)+0.375rem)] items-end justify-center pb-2.5">
            <AppLink stores={stores} size="sm" className="whitespace-nowrap">
              {t.start.open.getApp}
            </AppLink>
          </div>
          <div className="flex h-[calc(var(--good)+0.375rem)] items-end justify-center pb-2.5">
            <button
              type="button"
              className="btn btn-sm whitespace-nowrap bg-surface-default text-ink transition-colors hover:bg-ink hover:text-text-inverse"
              onClick={() => {
                OFFER_CATEGORIES.forEach((category, index) => {
                  const button = buttons.current.get(category);
                  if (button) setTimeout(() => putBack(button, category), index * 90);
                });
              }}
            >
              <RotateCcw aria-hidden className="max-sm:hidden" />
              {m.again}
            </button>
          </div>
        </div>
      ) : null}
      <p role="status" className="sr-only">
        {full ? m.full : ''}
      </p>
    </div>
  );
}

/** Fach im Regal: die Ware auf ihrem Brett oder, wenn sie in der Kiepe liegt, der freie Platz. */
function Shelf({
  category,
  label,
  packed,
  cleared,
  handle,
  ref,
}: {
  category: OfferCategory;
  label: string;
  packed: boolean;
  /** Alles ist in der Kiepe, dann stehen Knöpfe auf den Brettern. */
  cleared: boolean;
  handle: ReturnType<typeof useToss<OfferCategory>>['handle'];
  ref: (button: HTMLButtonElement | null) => void;
}) {
  const { x, y, width, height } = GOOD_BOX;
  return (
    <button
      ref={ref}
      type="button"
      aria-label={label}
      aria-pressed={packed}
      disabled={cleared}
      {...handle(category, packed)}
      className="group relative flex touch-pan-y select-none flex-col items-center"
    >
      <span
        data-shelf
        className="relative block h-(--good)"
        style={{ aspectRatio: `${width} / ${height}` }}
      >
        <span
          aria-hidden
          className={`absolute inset-x-0 bottom-1 top-[22%] rounded-lg border-2 border-dashed border-sand-400 ${
            packed && !cleared ? '' : 'invisible'
          }`}
        />
        <svg
          data-good
          viewBox={`${x} ${y} ${width} ${height}`}
          aria-hidden
          focusable="false"
          className="absolute inset-0 size-full cursor-grab overflow-visible drop-shadow-[3px_-4px_0_var(--color-ghost)] active:cursor-grabbing"
          style={{ transformOrigin: GRIP_ORIGIN }}
        >
          <use href={`#q-${category}`} />
        </svg>
      </span>
      <span aria-hidden className="block h-1.5 w-full bg-ink" />
    </button>
  );
}
