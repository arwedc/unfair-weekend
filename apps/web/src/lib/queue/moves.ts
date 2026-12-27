/**
 * Bewegungen der Leute in der Schlange über die Web Animations API, ohne React neu zu zeichnen.
 * `person` ist ein Element, in dem eine `Person` steckt.
 */

export function prefersReducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

const limb = (person: Element, name: string) => person.querySelector(`[data-limb="${name}"]`);
const body = (person: Element) => person.querySelector('svg');
/** Die Zeichnungen aller Leute im Element, ohne andere Bilder darin. */
const bodies = (group: Element) =>
  [...group.querySelectorAll('[data-limb="head"]')].flatMap((head) => head.closest('svg') ?? []);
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

/** Winkt herüber: Hier bin ich, nimm mich mit. */
export function greet(person: Element): void {
  if (prefersReducedMotion() || isBusy(person)) return;
  const timing = { duration: 1700, easing: 'ease-in-out' };
  limb(person, 'armBack')?.animate(
    [
      turn(0),
      { ...turn(-150), offset: 0.22 },
      { ...turn(-126), offset: 0.38 },
      { ...turn(-152), offset: 0.54 },
      { ...turn(-126), offset: 0.7 },
      turn(0),
    ],
    timing,
  );
  limb(person, 'head')?.animate(
    [turn(0), { ...turn(-7), offset: 0.25 }, { ...turn(-7), offset: 0.7 }, turn(0)],
    timing,
  );
}

/** Geht kurz in die Knie und schnellt hoch, `strength` 1 ist eine harte Landung. */
export function bounce(person: Element, strength = 0.3): void {
  if (prefersReducedMotion()) return;
  const scale = (x: number, y: number) => ({
    scale: `${1 + x * strength} ${1 + y * strength}`,
    transformOrigin: 'bottom',
  });
  body(person)?.animate(
    [
      scale(0, 0),
      { ...scale(0.24, -0.3), offset: 0.22 },
      { ...scale(-0.08, 0.1), offset: 0.6 },
      scale(0, 0),
    ],
    { duration: 240 + 200 * strength, easing: 'ease-out' },
  );
}

/** Zuckt zusammen und schaut sich um, weil nebenan jemand vom Himmel fällt. */
export function startle(person: Element, delay = 0): void {
  if (prefersReducedMotion()) return;
  body(person)?.animate(
    [
      { translate: '0 0' },
      { translate: '0 -6%', offset: 0.3 },
      { translate: '0 0', offset: 0.62 },
      { translate: '0 -1%', offset: 0.8 },
      { translate: '0 0' },
    ],
    { duration: 440, delay, easing: 'ease-out' },
  );
  limb(person, 'head')?.animate(
    [turn(0), { ...turn(-15), offset: 0.3 }, { ...turn(-11), offset: 0.8 }, turn(0)],
    { duration: 1300, delay, easing: 'ease-out' },
  );
}

/**
 * Gangarten: Ausschlag der Glieder und Neigung in Grad, `bob` hebt den Körper in Prozent, `stride`
 * ist die Länge eines Schritts als Anteil der Körpergröße.
 */
const GAITS = {
  walk: { leg: 16, arm: 0, armBack: 12, lean: 0, bob: 1.2, stride: 0.25 },
  run: { leg: 36, arm: -40, armBack: 40, lean: 6, bob: 3, stride: 0.42 },
} as const;

/**
 * Setzt Beine und Arme in Gang, `cycle` Millisekunden für zwei Schritte. In `group` gehen alle im
 * Gleichschritt. Die Rückgabe hält sie an.
 */
function march(group: Element, gait: keyof typeof GAITS, cycle: number, delay = 0): () => void {
  const { leg, arm, armBack, lean, bob } = GAITS[gait];
  const timing = { duration: cycle, delay, iterations: Infinity };
  const swing = (name: string, degrees: number) =>
    [...group.querySelectorAll(`[data-limb="${name}"]`)].map((part) =>
      part.animate([turn(degrees), turn(-degrees), turn(degrees)], {
        ...timing,
        easing: 'ease-in-out',
      }),
    );
  const upright = { translate: '0 0', rotate: `${lean}deg` };
  const moving = [
    ...swing('leg', leg),
    ...swing('legBack', -leg),
    ...(arm ? swing('arm', arm) : []),
    ...swing('armBack', armBack),
    ...bodies(group).map((person) =>
      person.animate([upright, { ...upright, translate: `0 -${bob}%` }, upright], {
        ...timing,
        duration: cycle / 2,
      }),
    ),
  ];
  return () => moving.forEach((animation) => animation.cancel());
}

/** Rennt auf der Stelle. Die Rückgabe hält sie an. */
export const sprint = (person: Element) => march(person, 'run', 340);

/** Stellt die Glieder von Hand, in Grad. Ohne Angaben hängen sie wieder normal. */
export function pose(
  person: Element,
  angles: Partial<Record<'head' | 'arm' | 'armBack' | 'leg' | 'legBack', number>> = {},
): void {
  for (const part of person.querySelectorAll<SVGGElement>('[data-limb]')) {
    const angle = angles[part.dataset.limb as keyof typeof angles];
    part.style.transform = angle ? `rotate(${angle.toFixed(1)}deg)` : '';
  }
}

/**
 * Geht oder rennt von `from` nach `to`, beides Pixel neben dem Platz der Person. Die Schritte passen
 * zum Tempo, damit die Füße nicht rutschen. Danach bleibt sie bei `to`, bis man die Bewegung
 * abbricht. Steht mehr als eine Person im Element, gehen alle zusammen.
 */
export function stroll(
  person: HTMLElement,
  from: number,
  to: number,
  { speed, delay = 0, gait = 'walk' }: { speed: number; delay?: number; gait?: keyof typeof GAITS },
): { finished: Promise<unknown>; cancel: () => void } {
  const height = bodies(person)[0]?.getBoundingClientRect().height ?? 0;
  const pace = ((height * GAITS[gait].stride) / speed) * 1000;
  const stand = march(person, gait, pace * 2, delay);
  const way = person.animate([{ translate: `${from}px 0` }, { translate: `${to}px 0` }], {
    duration: (Math.abs(to - from) / speed) * 1000,
    delay,
    fill: 'both',
  });
  return {
    finished: way.finished.then(stand),
    cancel() {
      stand();
      way.cancel();
    },
  };
}

/** Hüpft zweimal kurz: Hierher! */
export function hop(group: Element): void {
  if (prefersReducedMotion()) return;
  group.animate(
    [
      { translate: '0 0' },
      { translate: '0 -1.125rem', offset: 0.24 },
      { translate: '0 0', offset: 0.5 },
      { translate: '0 -0.625rem', offset: 0.72 },
      { translate: '0 0' },
    ],
    { duration: 640, easing: 'ease-out' },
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
