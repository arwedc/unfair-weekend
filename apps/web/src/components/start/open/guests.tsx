'use client';

import { useEffect, useRef, type Dispatch } from 'react';
import { cheer, stroll } from '@/lib/queue/moves';
import { useOnScreen } from '@/lib/use-on-screen';
import type { Waiter } from '@/lib/waitlist/types';
import { placeAt } from '../geometry';
import { Person } from '../person';
import { NumberPlate } from '../street';

/**
 * Der Moment, in dem der Laden aufgeht: Erst steht die Schlange noch davor (`waiting`), dann ist die
 * Tür auf, und alle rennen hinein (`entering`). Danach herrscht normaler Betrieb (`open`).
 */
export type Opening = 'waiting' | 'entering' | 'open';

/** So viele aus der Schlange rennen beim Öffnen hinein. Mehr sieht man auf keinem Bildschirm. */
export const GUESTS = 24;
/** Am Handy reichen weniger, die Straße ist dort kurz. */
const GUESTS_ON_PHONES = 12;

/** So lange freuen sich alle, bevor es losgeht. */
const CHEER_MS = 950;

/**
 * Die Schlange in dem Moment, in dem der Laden aufgeht. Sie steht da wie eben noch. Sobald jemand
 * hinsieht, jubeln alle, dann rennen sie durch die Tür. Der Rahmen endet an der Wand hinter der Tür
 * (`--door`), dort verschwinden sie.
 */
export function Guests({
  guests,
  opening,
  onOpening,
}: {
  guests: readonly Waiter[];
  opening: Opening;
  onOpening: Dispatch<Opening>;
}) {
  const crowd = useRef<HTMLDivElement>(null);
  const seen = useOnScreen(crowd, 0.5);
  const entering = opening === 'entering';

  useEffect(() => {
    if (!seen || entering) return;
    for (const person of people(crowd.current)) cheer(person, Math.random() * 180);
    const timer = setTimeout(() => onOpening('entering'), CHEER_MS);
    return () => clearTimeout(timer);
  }, [entering, onOpening, seen]);

  useEffect(() => {
    if (!entering) return;
    const door = crowd.current?.getBoundingClientRect().right ?? 0;
    const ways = people(crowd.current).map((person, index) =>
      stroll(person, 0, door - person.getBoundingClientRect().left + 12, {
        speed: 330 + Math.random() * 60,
        delay: 260 + index * 55,
        gait: 'run',
      }),
    );
    Promise.all(ways.map(({ finished }) => finished))
      .then(() => onOpening('open'))
      .catch(() => {});
    return () => ways.forEach((way) => way.cancel());
  }, [entering, onOpening]);

  return (
    <div
      ref={crowd}
      aria-hidden
      className="pointer-events-none absolute bottom-(--ground) left-0 right-(--door) h-(--ph) overflow-x-clip"
    >
      {/* Vorne überdeckt hinten, wie in der Schlange davor */}
      {guests
        .map((guest, at) => (
          <div
            key={guest.number}
            className={`absolute bottom-0 w-(--step) ${at < GUESTS_ON_PHONES ? '' : 'max-sm:hidden'}`}
            style={{ right: `calc(${placeAt(at)} - var(--door))` }}
          >
            <div data-guest>
              <Person
                figure={guest.figure}
                category={guest.category}
                invited={guest.invited}
                className="mx-auto h-(--ph)"
              />
            </div>
            <span className={`transition-opacity duration-500 ${entering ? 'opacity-0' : ''}`}>
              <NumberPlate number={guest.number} />
            </span>
          </div>
        ))
        .reverse()}
    </div>
  );
}

/** Alle, die gerade gezeichnet werden, von vorn nach hinten. */
const people = (crowd: Element | null) =>
  [...(crowd?.querySelectorAll<HTMLElement>('[data-guest]') ?? [])]
    .filter((person) => person.offsetWidth > 0)
    .reverse();
