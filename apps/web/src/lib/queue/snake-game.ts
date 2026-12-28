import { randomLook } from './look';
import { prefersReducedMotion } from './moves';
import { createPainter, type Gesture } from './painter';
import {
  advance,
  queueLength,
  resize,
  squareOf,
  startRound,
  strolling,
  type Walker,
  type World,
} from './snake';
import { steer } from './steering';

/** So viele verschiedene Leute laufen herum. */
const CAST = 20;
const GESTURE_MS = { cheer: 760, wave: 1700 } as const;
/** Am Ende jubelt die Schlange von vorn nach hinten. */
const CHEER_WAVE_MS = 55;
/** So oft winkt in der Runde jemand herüber. Vorher jubeln ab und zu alle, dann stehen sie still. */
const WAVE_EVERY_MS = 2600;
const IDLE_CHEERS = 3;

export interface Score {
  /** Leute in der Schlange, einen selbst mitgezählt. */
  people: number;
  seconds: number;
  /** So lang war die Schlange in dieser Runde höchstens. */
  longest: number;
}

export interface SnakeGame {
  /** Beginnt eine Runde. `from` ist die Stelle, auf die man mit der Maus geklickt hat. */
  start: (from?: { x: number; y: number }) => void;
  /** Bricht eine laufende Runde ab und stellt alles auf Anfang. */
  stop: () => void;
  /** Aussehen der eigenen Figur. */
  dress: (figure: string) => void;
  /** Die eigene Figur ist gerade woanders unterwegs. Kommt sie zurück, steht alles auf Anfang. */
  setAway: (away: boolean) => void;
  /** Wo die eigene Figur steht, gemessen im Fenster des Browsers. */
  whereIsLead: () => DOMRect;
  destroy: () => void;
}

/**
 * Das Spiel im Schaufenster: Leinwand, Uhr und Steuerung. React startet es nur und zeigt an, was es
 * meldet, denn 60-mal in der Sekunde neu zu zeichnen wäre dafür zu viel.
 */
export function createSnakeGame(
  canvas: HTMLCanvasElement,
  own: string,
  on: {
    score: (score: Score) => void;
    /** Durch die eigene Schlange gelaufen, die Stelle zählt ab der Ecke der Leinwand. */
    bumped: (at: { x: number; y: number }) => void;
    /** Die Runde ist um, `longest` war die längste Schlange. */
    over: (longest: number) => void;
    /** Abgebrochen, weil man Escape gedrückt oder weggescrollt hat. */
    stopped: () => void;
  },
): SnakeGame | null {
  const painter = createPainter(canvas);
  if (!painter) return null;
  const still = prefersReducedMotion();
  const cast = Array.from({ length: CAST }).reduce<string[]>(
    (figures) => [...figures, randomLook(figures.at(-1) ?? own)],
    [],
  );
  let figure = own;
  let away = false;
  let world: World | null = null;
  let visible = false;
  let frame = 0;
  let last = 0;
  let letGo: (() => void) | null = null;
  let shown = '';
  const gestures = new Map<Walker, { kind: Gesture['kind']; from: number }>();

  const gestureOf = (now: number) => (walker: Walker) => {
    const gesture = gestures.get(walker);
    if (!gesture || now < gesture.from) return null;
    return { kind: gesture.kind, progress: (now - gesture.from) / GESTURE_MS[gesture.kind] };
  };
  const paint = (now: number) => {
    if (!world) return;
    painter.paint({
      lead: away ? null : world.lead,
      people: [...world.followers, ...world.others],
      gestureOf: gestureOf(now),
      arrow: world.mode === 'round',
      seconds: now / 1000,
    });
  };

  const tick = (now: number) => {
    frame = 0;
    if (!world) return;
    const seconds = Math.min(0.1, Math.max(0, now - last) / 1000);
    last = now;
    for (const happening of advance(world, seconds, cast)) {
      if (happening.kind === 'joined') navigator.vibrate?.(8);
      if (happening.kind === 'bumped') {
        navigator.vibrate?.([20, 40, 20]);
        on.bumped({ x: happening.who.x, y: happening.who.y - world.square.size });
      }
      if (happening.kind === 'over') finish(world, now);
    }
    if (world.mode === 'round') report(world);
    for (const [walker, { kind, from }] of gestures) {
      if (now > from + GESTURE_MS[kind]) gestures.delete(walker);
    }
    paint(now);
    const settling =
      world.mode === 'over' &&
      (world.followers.some(({ dash }) => dash) || world.others.some(({ goal }) => goal));
    if (world.mode === 'stroll' || world.mode === 'round' || settling || gestures.size > 0) wake();
  };
  const wake = () => {
    if (frame || !visible || !world) return;
    if (last === 0) last = performance.now();
    frame = requestAnimationFrame(tick);
  };
  const pause = () => {
    cancelAnimationFrame(frame);
    frame = 0;
    last = 0;
  };

  const report = (current: World) => {
    const score = {
      people: queueLength(current),
      seconds: Math.ceil(current.clock),
      longest: current.longest,
    };
    const text = `${score.people} ${score.seconds}`;
    if (text === shown) return;
    shown = text;
    on.score(score);
  };
  const finish = (current: World, now: number) => {
    letGo?.();
    letGo = null;
    if (!still) {
      [current.lead, ...current.followers].forEach((walker, index) => {
        gestures.set(walker, { kind: 'cheer', from: now + index * CHEER_WAVE_MS });
      });
    }
    on.over(current.longest);
  };

  /** Alles auf Anfang: Die lange Schlange läuft um den Knopf herum. */
  const settle = (arrived: boolean) => {
    letGo?.();
    letGo = null;
    gestures.clear();
    const square = squareOf(canvas.clientWidth, canvas.clientHeight);
    painter.resize(square);
    world = strolling(square, figure, cast, { arrived: arrived || still });
    paint(performance.now());
    wake();
  };

  const sizes = new ResizeObserver(() => {
    const { clientWidth, clientHeight } = canvas;
    if (!clientWidth || !clientHeight) return;
    if (!world || world.mode === 'stroll' || world.mode === 'rest') {
      settle(world?.mode === 'rest');
      return;
    }
    const square = squareOf(clientWidth, clientHeight);
    painter.resize(square);
    resize(world, square);
    paint(performance.now());
  });
  sizes.observe(canvas);

  const sight = new IntersectionObserver(([entry]) => {
    visible = entry?.isIntersecting ?? false;
    if (visible) wake();
    else {
      pause();
      if (world?.mode === 'round') stop();
    }
  });
  sight.observe(canvas);

  let ticks = 0;
  let cheers: number = IDLE_CHEERS;
  const idle = setInterval(() => {
    if (!world || !visible || document.hidden || still || gestures.size > 0) return;
    if (world.mode === 'round') {
      const waiting = world.others.filter(({ goal }) => !goal);
      const walker = waiting[Math.floor(Math.random() * waiting.length)];
      if (walker) gestures.set(walker, { kind: 'wave', from: performance.now() });
      return;
    }
    ticks += 1;
    if (world.mode !== 'rest' || cheers === 0 || ticks % 3 !== 0) return;
    cheers -= 1;
    const now = performance.now();
    [world.lead, ...world.followers].forEach((walker, index) => {
      gestures.set(walker, { kind: 'cheer', from: now + index * CHEER_WAVE_MS });
    });
    wake();
  }, WAVE_EVERY_MS);

  function stop() {
    settle(true);
    on.stopped();
  }

  return {
    start(from) {
      if (!world) return;
      gestures.clear();
      startRound(world);
      shown = '';
      report(world);
      const inCanvas = (x: number, y: number) => {
        const { left, top } = canvas.getBoundingClientRect();
        const { square } = world as World;
        return {
          x: Math.min(square.right, Math.max(square.left, x - left)),
          y: Math.min(square.bottom, Math.max(square.top, y - top)),
        };
      };
      const point = (x: number, y: number) => {
        if (world) world.aim = { kind: 'point', ...inCanvas(x, y), there: false };
      };
      if (from) point(from.x, from.y);
      letGo?.();
      letGo = steer(canvas.closest('[data-steer]') ?? canvas, {
        point,
        heading(angle) {
          if (world) world.aim = { kind: 'heading', angle };
        },
        stop,
      });
      last = 0;
      wake();
    },
    stop,
    dress(next) {
      figure = next;
      if (!world || world.lead.figure === next) return;
      world.lead.figure = next;
      paint(performance.now());
    },
    setAway(next) {
      if (away === next) return;
      away = next;
      if (!away && world?.mode === 'over') stop();
      else paint(performance.now());
    },
    whereIsLead() {
      const { left, top } = canvas.getBoundingClientRect();
      const size = world?.square.size ?? 0;
      const { x, y } = world?.lead ?? { x: 0, y: 0 };
      return new DOMRect(left + x - size * 0.1875, top + y - size, size * 0.375, size);
    },
    destroy() {
      letGo?.();
      pause();
      clearInterval(idle);
      sizes.disconnect();
      sight.disconnect();
      world = null;
    },
  };
}
