'use client';

import { useEffect, useRef, useState } from 'react';
import { OFFER_CATEGORIES, type OfferCategory } from '@repo/shared';
import { randomLook } from '@/lib/queue/look';
import { prefersReducedMotion, stroll } from '@/lib/queue/moves';
import { steadyRandom } from '@/lib/queue/random';
import { useOnScreen } from '@/lib/use-on-screen';
import { Person } from '../person';

/**
 * Wer beim ersten Bild schon unterwegs ist: wie weit links von der Tür (in rem) und wohin. Am Handy
 * beginnt die Straße gleich neben der Tür, dort reichen die ersten drei.
 */
const FIRST: readonly { from: number; out: boolean }[] = [
  { from: 0.25, out: false },
  { from: -13, out: true },
  { from: -21, out: false },
  { from: -30, out: true },
  { from: -41, out: false },
];

interface Walk {
  /** Zählt die Wege dieser Person, bei 0 ist sie mittendrin. */
  trip: number;
  /** Kommt heraus, sonst geht sie hinein. */
  out: boolean;
  figure: string;
  /** Trägt eine Kiepe. Hinein geht sie leer, heraus kommt sie voll. */
  basket: boolean;
  goods: readonly OfferCategory[];
}

const pick = (random: () => number) =>
  OFFER_CATEGORIES[Math.floor(random() * OFFER_CATEGORIES.length)] ?? 'sonstiges';

function shopping(random: () => number, basket: boolean): readonly OfferCategory[] {
  return Array.from({ length: basket ? 2 + Math.floor(random() * 4) : 1 }, () => pick(random));
}

function firstWalk(index: number, out: boolean, trip: number): Walk {
  const random = steadyRandom((index + 3) * 7703);
  const basket = random() < 0.4;
  return {
    trip,
    out,
    figure: randomLook(undefined, random),
    basket,
    goods: out ? shopping(random, basket) : [],
  };
}

/** Wer drin war, kommt mit Waren wieder heraus. Danach kommt jemand Neues. */
function nextWalk({ trip, out, figure, basket }: Walk): Walk {
  if (!out) {
    return { trip: trip + 1, out: true, figure, basket, goods: shopping(Math.random, basket) };
  }
  return {
    trip: trip + 1,
    out: false,
    figure: randomLook(figure),
    basket: Math.random() < 0.4,
    goods: [],
  };
}

/**
 * Leute, die im Laden ein und aus gehen. Steht in der Tür: Der Rahmen ist so breit wie sie, und was
 * danach im Haus kommt, verdeckt sie, sobald sie drin sind.
 */
export function Strollers({
  fresh,
}: {
  /** Eben sind alle hineingerannt: Die Straße ist leer, und die Ersten kommen wieder heraus. */
  fresh: boolean;
}) {
  const doorway = useRef<HTMLDivElement>(null);
  const visible = useOnScreen(doorway);
  return (
    <div ref={doorway} aria-hidden className="pointer-events-none absolute inset-0">
      {FIRST.map((first, index) => (
        <Stroller key={index} index={index} {...first} fresh={fresh} moving={visible} />
      ))}
    </div>
  );
}

function Stroller({
  index,
  from,
  out,
  fresh,
  moving,
}: {
  index: number;
  from: number;
  out: boolean;
  fresh: boolean;
  moving: boolean;
}) {
  const person = useRef<HTMLDivElement>(null);
  const [walk, setWalk] = useState(() => firstWalk(index, out, fresh ? 1 : 0));

  useEffect(() => {
    const element = person.current;
    const doorway = element?.parentElement?.getBoundingClientRect();
    const width = element?.offsetWidth;
    if (!element || !doorway || !width || prefersReducedMotion()) return;
    const away = -(doorway.left + (doorway.width + width) / 2 + width);
    const inside = doorway.width / 2 + width * 1.5;
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
    const first = walk.trip === 0;
    const speed = 56 + Math.random() * 26;
    /** Millisekunden für den ganzen Weg. Kurze Wege haben kurze Pausen, sonst steht die Tür leer. */
    const whole = ((inside - away) / speed) * 1000;
    const way = stroll(
      element,
      first ? from * rem : walk.out ? inside : away,
      walk.out ? away : inside,
      {
        speed,
        delay: first
          ? 0
          : fresh && walk.trip === 1
            ? index * 700
            : 300 + Math.random() * Math.min(walk.out ? 2500 : 6000, whole * 0.8),
      },
    );
    way.finished.then(() => setWalk(nextWalk(walk))).catch(() => {});
    return () => way.cancel();
  }, [fresh, from, index, walk]);

  // Außerhalb des Bilds bleiben alle stehen, wo sie sind.
  useEffect(() => {
    for (const animation of person.current?.getAnimations({ subtree: true }) ?? []) {
      if (moving) animation.play();
      else animation.pause();
    }
  }, [moving, walk]);

  return (
    <div
      ref={person}
      className={`absolute bottom-[3px] left-1/2 -ml-[calc(var(--ph)*0.1875)] ${
        index > 2 ? 'max-sm:hidden' : ''
      }`}
      style={{ translate: fresh ? '-100vw 0' : `${from}rem 0` }}
    >
      <Person
        figure={walk.figure}
        category={walk.basket ? null : walk.goods[0]}
        packed={walk.basket ? walk.goods : undefined}
        mirrored={walk.out}
        className="h-(--ph)"
      />
    </div>
  );
}
