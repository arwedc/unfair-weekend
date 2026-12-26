'use client';

import { ArrowUp } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Drawing } from '@/components/figures/figure';
import { TOWERS } from '@/components/figures/figures.generated';
import { buttonClass } from '@/components/ui';
import { useT } from '@/lib/i18n/context';
import { randomLook } from '@/lib/queue/look';
import { prefersReducedMotion } from '@/lib/queue/moves';
import { steadyRandom } from '@/lib/queue/random';
import { along, STEPS, zigzag } from '@/lib/queue/stairs';
import { useWaitlist } from '@/lib/waitlist/store';
import { Person } from './person';

type City = keyof typeof STEPS;

/** Bild je Turm: Boden unten, Treppe links, Turm rechts. */
const WIDTH = 340;
const HEIGHT = 545;
const GROUND = HEIGHT;
const CLIMB_MS = 1800;

const STAIRS = {
  muenster: zigzag({ left: 18, right: 76, bottom: GROUND - 5, top: GROUND - 330, landing: 142 }, 9),
  koeln: zigzag({ left: 26, right: 72, bottom: GROUND - 5, top: GROUND - 322, landing: 128 }, 9),
} as const satisfies Record<City, ReturnType<typeof zigzag>>;

const points = (list: readonly (readonly [number, number])[]) => list.map(String).join(' ');

/**
 * Münster gegen Köln: Jede Person in der Schlange ist eine Stufe auf dem Turm ihrer Stadt. Sobald
 * die Türme ins Bild kommen, laufen die beiden bis zum heutigen Stand hoch.
 */
export function Race() {
  const { t } = useT();
  const m = t.start.race;
  const { waitlist, known, place } = useWaitlist();
  const towers = useRef<HTMLDivElement>(null);
  /** Anteil des Wegs, den die beiden gerade schon gelaufen sind. */
  const [climbed, setClimbed] = useState(1);

  useEffect(() => {
    const element = towers.current;
    if (!element || prefersReducedMotion()) return;
    let frame = 0;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) {
          // Noch außerhalb des Bilds: unten warten lassen.
          setClimbed(0);
          return;
        }
        observer.disconnect();
        const began = performance.now();
        const step = (time: number) => {
          const progress = Math.min(1, Math.max(0, (time - began) / CLIMB_MS));
          setClimbed(1 - (1 - progress) ** 3);
          if (progress < 1) frame = requestAnimationFrame(step);
        };
        frame = requestAnimationFrame(step);
      },
      { threshold: 0.35 },
    );
    observer.observe(element);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, []);

  if (!known) return null;
  return (
    <section
      aria-labelledby="rennen"
      className="rounded-2xl rounded-tr-arc-xl bg-block-sky px-5 pt-10 text-ink sm:px-12 sm:pt-14"
    >
      <h2 id="rennen" className="max-w-2xl pr-10 text-section">
        {m.title}
      </h2>
      <p className="mt-3 max-w-2xl text-lead">{m.text}</p>
      <div ref={towers} className="mt-8 grid grid-cols-2 gap-x-3 sm:gap-x-10 lg:mt-12 lg:gap-x-20">
        {(Object.keys(STEPS) as City[]).map((city) => (
          <Tower
            key={city}
            city={city}
            people={waitlist.status[city]}
            climbed={climbed}
            figure={
              place?.city === city
                ? place.figure
                : randomLook(undefined, steadyRandom(city === 'koeln' ? 90210 : 48143))
            }
          />
        ))}
      </div>
      <div className="-mx-5 rounded-b-2xl bg-sand-100 px-5 py-5 text-center sm:-mx-12">
        <a href="#anstellen" className={buttonClass()}>
          <ArrowUp aria-hidden />
          {place ? t.start.place.open(place.number) : m.join}
        </a>
      </div>
    </section>
  );
}

function Tower({
  city,
  people,
  climbed,
  figure,
}: {
  city: City;
  people: number;
  climbed: number;
  figure: string;
}) {
  const { t } = useT();
  const m = t.start.race;
  const all = STEPS[city];
  const reached = Math.min(people, all);
  const image = TOWERS[city];
  const { at, path } = along(STAIRS[city], (reached / all) * climbed);
  return (
    <div className="mx-auto flex w-full max-w-[24rem] flex-col">
      <h3 className="text-headline sm:text-title2">{m.towers[city].name}</h3>
      <p className="text-callout tabular-nums">{m.step(reached, all)}</p>
      <p className="text-callout font-semibold">{reached < all ? m.left(all - reached) : m.top}</p>
      <div aria-hidden className="relative mt-auto pt-6">
        <div className="relative" style={{ aspectRatio: `${WIDTH} / ${HEIGHT}` }}>
          <Drawing
            image={image}
            className="absolute bottom-0 h-auto max-w-none"
            style={{
              left: city === 'koeln' ? '29.4%' : '15%',
              width: `${(image.width / WIDTH) * 100}%`,
            }}
          />
          <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} className="absolute inset-0 size-full">
            <g fill="none" strokeLinecap="round" strokeLinejoin="round">
              <polyline points={points(STAIRS[city])} strokeWidth="9" className="stroke-ink" />
              <polyline
                points={points(STAIRS[city])}
                strokeWidth="5"
                strokeDasharray="1 8"
                className="stroke-sand-400"
              />
              {reached > 0 ? (
                <polyline points={points(path)} strokeWidth="9" className="stroke-accent-solid" />
              ) : null}
            </g>
          </svg>
          <span
            className="absolute h-[15%] -translate-x-1/2"
            style={{
              left: `${(at[0] / WIDTH) * 100}%`,
              bottom: `${100 - ((at[1] - 3) / HEIGHT) * 100}%`,
            }}
          >
            <Person figure={figure} className="h-full" />
          </span>
        </div>
      </div>
    </div>
  );
}
