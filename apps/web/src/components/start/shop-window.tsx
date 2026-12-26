'use client';

import { ChevronRight } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { useT } from '@/lib/i18n/context';
import { LOOK_PARTS, lookWears, type LookPart } from '@/lib/queue/look';
import { bounce, greet } from '@/lib/queue/moves';
import type { TravellerHandle } from '@/lib/queue/use-traveller';
import { Person } from './person';
import { SpeechBubble } from './speech-bubble';

/** So oft winkt die Figur herüber, dann wartet sie still. */
const GREETINGS = 5;

/**
 * Schaufenster mit der eigenen Figur. Man zieht sie Teil für Teil um: mit den Knöpfen daneben oder
 * mit einem Tipp auf die Stelle. Danach nimmt man sie in die Hand und setzt sie in die Schlange.
 */
export function ShopWindow({
  figure,
  own,
  away,
  handle,
  onDress,
}: {
  figure: string;
  /** Hat schon einen Platz: Dann geht es nur noch ums Umziehen. */
  own: boolean;
  /** Gerade unterwegs oder in der Schlange. */
  away: boolean;
  handle: TravellerHandle;
  onDress: (part: LookPart) => void;
}) {
  const { t } = useT();
  const m = t.start.figure;
  const model = useRef<HTMLDivElement>(null);
  const wears = lookWears(figure);

  const shown = useRef(figure);
  useEffect(() => {
    if (shown.current === figure) return;
    shown.current = figure;
    if (model.current) bounce(model.current);
  }, [figure]);

  useEffect(() => {
    if (own || away) return;
    let left = GREETINGS;
    const timer = setInterval(() => {
      if (document.hidden || !model.current) return;
      greet(model.current);
      left -= 1;
      if (left === 0) clearInterval(timer);
    }, 4200);
    return () => clearInterval(timer);
  }, [away, own]);

  return (
    <div
      data-cabin
      className="relative mt-4 min-h-0 flex-1 overflow-hidden rounded-t-lg bg-block-sky lg:mt-5"
    >
      <span
        aria-hidden
        className="absolute bottom-0 right-[33%] aspect-square h-[92%] translate-x-1/2 rounded-full bg-block-cream"
      />
      <span aria-hidden className="absolute inset-x-0 bottom-0 h-[8%] bg-sand-200" />
      {away ? null : (
        <SpeechBubble
          tail={82}
          className="absolute left-2 top-2.5 w-31 bg-surface-default text-[0.9375rem] [--bubble:var(--color-surface-default)] motion-safe:animate-fade-in @lg:left-6 @lg:top-7 @lg:w-52 @lg:px-5 @lg:py-3.5 @lg:text-title3"
        >
          {own ? m.hintOwn : m.hint}
        </SpeechBubble>
      )}
      <div className="absolute inset-y-0 right-2.5 flex items-end gap-2 lg:right-6 lg:gap-7">
        <div
          ref={model}
          aria-hidden
          {...handle}
          className={`mb-[4%] aspect-[3/8] h-[76%] touch-none select-none ${
            own ? 'cursor-pointer' : 'cursor-grab active:cursor-grabbing'
          } ${away ? 'opacity-0' : ''}`}
        >
          <Person figure={figure} className="h-full" />
        </div>
        <div
          role="group"
          aria-label={m.label}
          className="flex h-full flex-col justify-center gap-1 lg:gap-1.5"
        >
          {LOOK_PARTS.map((part) => {
            const label = part === 'legs' && wears.dress ? m.shoes : m.parts[part];
            return (
              <button
                key={part}
                type="button"
                aria-label={m.change(label)}
                disabled={part === 'hair' && wears.headscarf}
                onClick={() => onDress(part)}
                className="flex h-8 items-center justify-between gap-1.5 rounded-full bg-surface-default pl-3 pr-1.5 text-footnote font-semibold text-ink transition-colors hover:bg-ink hover:text-text-inverse disabled:bg-surface-default/50 disabled:text-ink/50 lg:h-[clamp(2rem,5.1svh,2.5rem)] lg:gap-3 lg:pl-4 lg:pr-2.5 lg:text-callout"
              >
                {label}
                <ChevronRight aria-hidden className="size-4" />
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
