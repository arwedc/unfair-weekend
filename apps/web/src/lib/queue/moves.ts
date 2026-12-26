/**
 * Bewegungen der Leute in der Schlange über die Web Animations API, ohne React neu zu zeichnen.
 * `person` ist ein Element, in dem eine `Person` steckt.
 */

export function prefersReducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

const limb = (person: Element, name: string) => person.querySelector(`[data-limb="${name}"]`);
const body = (person: Element) => person.querySelector('svg');
const turn = (degrees: number) => ({ transform: `rotate(${degrees}deg)` });

/** Bewegt sich die Person schon? Dann nicht mittendrin von vorn anfangen. */
function isBusy(person: Element): boolean {
  return person.getAnimations({ subtree: true }).some(({ playState }) => playState !== 'finished');
}

/** La-Ola: hochhüpfen und beide Arme hoch. */
export function cheer(person: Element, delay = 0): void {
  if (prefersReducedMotion() || isBusy(person)) return;
  const timing = { duration: 760, delay, easing: 'cubic-bezier(.35,.05,.3,1)' };
  body(person)?.animate(
    [
      { translate: '0 0' },
      { translate: '0 1.5%', offset: 0.12 },
      { translate: '0 -10%', offset: 0.42 },
      { translate: '0 0', offset: 0.78 },
      { translate: '0 0' },
    ],
    timing,
  );
  limb(person, 'arm')?.animate(
    [turn(0), { ...turn(-158), offset: 0.36 }, { ...turn(-142), offset: 0.55 }, turn(0)],
    timing,
  );
  limb(person, 'armBack')?.animate(
    [turn(0), { ...turn(-168), offset: 0.4 }, { ...turn(-154), offset: 0.58 }, turn(0)],
    timing,
  );
  limb(person, 'head')?.animate([turn(0), { ...turn(-9), offset: 0.4 }, turn(0)], timing);
}

/** Kleine Regung beim Warten: umschauen oder von einem Bein aufs andere treten. */
export function fidget(person: Element, random: () => number = Math.random): void {
  if (prefersReducedMotion() || isBusy(person)) return;
  if (random() < 0.6) {
    limb(person, 'head')?.animate(
      [turn(0), { ...turn(-11), offset: 0.25 }, { ...turn(6), offset: 0.65 }, turn(0)],
      { duration: 1500, easing: 'ease-in-out' },
    );
    return;
  }
  limb(person, 'leg')?.animate(
    [turn(0), { ...turn(12), offset: 0.3 }, { ...turn(-3), offset: 0.7 }, turn(0)],
    { duration: 700, easing: 'ease-in-out' },
  );
}

/** Kommt von links angelaufen und bleibt an ihrem Platz stehen. */
export function walkIn(person: HTMLElement, distance: number): Promise<unknown> {
  if (prefersReducedMotion()) return Promise.resolve();
  const steps = Math.max(2, Math.round(distance / 46));
  const duration = steps * 300;
  const swing = (degrees: number) =>
    Array.from({ length: steps * 2 + 1 }, (_, index) =>
      turn(index === steps * 2 ? 0 : index % 2 === 0 ? degrees : -degrees),
    );
  limb(person, 'leg')?.animate(swing(20), { duration });
  limb(person, 'legBack')?.animate(swing(-20), { duration });
  limb(person, 'armBack')?.animate(swing(16), { duration });
  return person.animate([{ translate: `${-distance}px 0` }, { translate: '0 0' }], {
    duration,
    easing: 'linear',
  }).finished;
}
