import { describe, expect, it } from 'vitest';
import { COUCH, DOOR, SPOT, UP, type Moment } from './moments';
import {
  advance,
  isResting,
  LYING,
  PULL_DISTANCE,
  SCAN_SECONDS,
  stanceOf,
  viewOf,
  walkerAt,
  type Walker,
  type Wish,
} from './walk';

const FRAME = 1 / 60;

/** Lässt die Zeit laufen, bis die Figur steht. Gibt alle Bilder zurück. */
function play(from: Walker, wish: Wish, limit = 20): { frames: Walker[]; seconds: number } {
  const frames = [from];
  let seconds = 0;
  let walker = from;
  while (!isResting(walker, wish) && seconds < limit) {
    walker = advance(walker, wish, FRAME);
    frames.push(walker);
    seconds += FRAME;
  }
  return { frames, seconds };
}

const last = (frames: Walker[]): Walker => frames.at(-1) ?? LYING;
const feet = (to: Moment): Wish => ({ by: 'feet', to });
/** Zieht so lange mit der Hand an derselben Stelle. */
function hold(from: Walker, x: number, seconds: number, drag = x - from.x): Walker {
  let walker = from;
  for (let time = 0; time < seconds; time += FRAME) {
    walker = advance(walker, { by: 'hand', x, drag }, FRAME);
  }
  return walker;
}

describe('von allein', () => {
  const { frames, seconds } = play(LYING, feet(3));

  it('kommt sie von der Couch bis zum freien Platz', () => {
    expect(last(frames)).toMatchObject({ phase: 'walking', x: SPOT, speed: 0, facing: 'right' });
    expect(viewOf(last(frames))).toEqual({
      moment: 3,
      minute: 19 * 60,
      card: 'away',
      scanning: false,
      cooking: true,
    });
  });

  it('dauert der ganze Abend nur ein paar Sekunden', () => {
    expect(seconds).toBeGreaterThan(5);
    expect(seconds).toBeLessThan(9);
  });

  it('geht sie nie ohne Scannen durch die Tür', () => {
    for (const { x, scan } of frames) {
      if (x > DOOR) expect(scan).toBeGreaterThanOrEqual(SCAN_SECONDS);
    }
  });

  it('kommt jeder Moment einmal dran, in der richtigen Reihenfolge', () => {
    const moments = frames.map((walker) => viewOf(walker).moment);
    expect([...new Set(moments)]).toEqual([0, 1, 2, 3]);
    expect(moments).toEqual([...moments].sort());
  });

  it('springt sie nirgends', () => {
    let before = stanceOf(LYING);
    for (const walker of frames) {
      const stance = stanceOf(walker);
      expect(Math.abs(stance.x - before.x)).toBeLessThan(12);
      expect(Math.abs(stance.y - before.y)).toBeLessThan(12);
      expect(Math.abs(stance.turn - before.turn)).toBeLessThan(12);
      before = stance;
    }
  });
});

describe('zu einem bestimmten Moment', () => {
  it.each([1, 2, 3] as const)('bleibt sie bei Moment %i stehen', (moment) => {
    const { frames } = play(LYING, feet(moment));
    expect(viewOf(last(frames)).moment).toBe(moment);
  });

  it('findet sie von überall zurück auf die Couch', () => {
    for (const moment of [1, 2, 3] as const) {
      const { frames, seconds } = play(walkerAt(moment), feet(0));
      expect(last(frames)).toEqual(LYING);
      expect(seconds).toBeLessThan(3);
    }
  });

  it('muss sie nach dem Heimweg den Code wieder zeigen', () => {
    const outside = last(play(walkerAt(3), feet(1)).frames);
    expect(outside).toMatchObject({ x: UP, scan: 0 });
  });

  it('steht sie ohne Bewegung genauso da wie nach dem Weg', () => {
    for (const moment of [0, 1, 2, 3] as const) {
      const jumped = walkerAt(moment);
      expect(isResting(jumped, feet(moment))).toBe(true);
      expect(viewOf(jumped)).toEqual(viewOf(last(play(LYING, feet(moment)).frames)));
    }
  });
});

describe('an der Hand', () => {
  it('bleibt sie liegen, solange man zu wenig zieht, und sinkt dann zurück', () => {
    const pulled = hold(LYING, COUCH + 40, 1);
    expect(pulled.phase).toBe('lying');
    expect(pulled.pull).toBeCloseTo(40 / PULL_DISTANCE);
    const { frames, seconds } = play(pulled, feet(0));
    expect(last(frames)).toMatchObject({ phase: 'lying', pull: 0 });
    expect(seconds).toBeLessThan(1);
  });

  it('steht sie auf und läuft der Hand nach', () => {
    const walker = hold(LYING, 520, 3);
    expect(walker.phase).toBe('walking');
    expect(walker.x).toBeCloseTo(520, 0);
  });

  it('wartet sie auch mit der Hand weit rechts an der Tür', () => {
    const early = hold(walkerAt(1), 1200, 1.4);
    expect(early.x).toBe(DOOR);
    expect(hold(early, 1200, 3).x).toBe(SPOT);
  });

  it('setzt sie sich wieder hin, wenn man sie zur Couch zurückzieht', () => {
    expect(hold(walkerAt(2), 120, 4, -600)).toMatchObject({ phase: 'lying', x: COUCH });
  });
});

describe('stanceOf', () => {
  it('liegt am Anfang und steht an der Tür gerade', () => {
    expect(stanceOf(LYING)).toMatchObject({ x: COUCH, turn: -56 });
    expect(stanceOf(walkerAt(2))).toMatchObject({ x: DOOR, y: 0, turn: 0 });
  });

  it('sieht beim Liegen, Aufstehen und Stehen lückenlos aus', () => {
    const start = stanceOf({ ...LYING, phase: 'rising' });
    expect(start).toEqual(stanceOf(LYING));
    const end = stanceOf({ ...LYING, phase: 'rising', age: 0.62 });
    expect(end.x).toBeCloseTo(UP);
    expect(end.y).toBeCloseTo(0);
    expect(end.turn).toBeCloseTo(0);
  });
});
