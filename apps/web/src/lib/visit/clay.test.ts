import { describe, expect, it } from 'vitest';
import { clayAt, clayPath, TURN } from './clay';

/** Höchster Punkt der Vase über der Scheibe. */
const height = (seconds: number) =>
  Math.max(
    ...(clayPath(seconds).match(/-?\d+(\.\d+)?/g) ?? [])
      .filter((_, index) => index % 2 === 1)
      .map((value) => -Number(value)),
  );

describe('clayAt', () => {
  it('wächst, hängt am Ende schief und fällt zusammen', () => {
    expect(clayAt(0)).toEqual({ grown: 0, slump: 0 });
    expect(clayAt(TURN * 0.6).grown).toBe(1);
    expect(clayAt(TURN * 0.85).slump).toBeCloseTo(1);
    expect(clayAt(TURN * 0.97).grown).toBe(0);
  });

  it('fängt danach ohne Sprung von vorn an', () => {
    expect(clayAt(TURN)).toEqual(clayAt(0));
    expect(clayAt(TURN * 1.5)).toEqual(clayAt(TURN * 0.5));
  });
});

describe('clayPath', () => {
  it('steht immer auf der Scheibe und wird dreimal so hoch wie der Klumpen', () => {
    expect(height(0)).toBeCloseTo(34, 0);
    expect(height(TURN * 0.6)).toBeCloseTo(102, 0);
    expect(clayPath(3)).toMatch(/^M\S+ 0\.0C.*Z$/);
  });

  it('hat in jedem Moment gleich viele Punkte', () => {
    const count = (seconds: number) => clayPath(seconds).split(/[ CL]/).length;
    expect(new Set([0, 1, 2.5, 4, 5.5, 7].map(count)).size).toBe(1);
  });
});
