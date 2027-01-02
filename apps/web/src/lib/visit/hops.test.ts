import { describe, expect, it } from 'vitest';
import { hopFrames, toTransform, type Position } from './hops';

const HOME: Position = { x: 320, y: 0, scale: 0.7 };
const DOOR: Position = { x: 150, y: 0, scale: 0.7 };
const SPOT: Position = { x: 280, y: 186, scale: 1 };

/** Liest die Lage wieder aus dem Bild. */
function read(frame: Keyframe | undefined): Position {
  const [x = 0, y = 0, scale = 0] = String(frame?.transform)
    .match(/-?[\d.]+/g)
    ?.map(Number) as number[];
  return { x, y: 0 - y, scale };
}

describe('hopFrames', () => {
  const frames = hopFrames(HOME, [
    { to: HOME, until: 200 },
    { to: DOOR, until: 600, rise: 40 },
    { to: SPOT, until: 1300, up: true },
  ]);
  const at = (time: number) =>
    read(
      frames.reduce((near, frame) =>
        Math.abs(Number(frame.offset) * 1300 - time) < Math.abs(Number(near.offset) * 1300 - time)
          ? frame
          : near,
      ),
    );

  it('beginnt am Start und endet genau am Ziel', () => {
    expect(frames[0]).toEqual({ transform: toTransform(HOME), offset: 0 });
    expect(frames.at(-1)).toEqual({ transform: toTransform(SPOT), offset: 1 });
  });

  it('hält die Reihenfolge der Bilder ein', () => {
    const offsets = frames.map(({ offset }) => Number(offset));
    expect(offsets).toEqual([...offsets].sort((a, b) => a - b));
  });

  it('bleibt beim Klingeln stehen', () => {
    expect(at(100)).toEqual(HOME);
  });

  it('ist in der Mitte des Sprungs am höchsten und landet in der Tür', () => {
    expect(at(400).y).toBe(40);
    expect(at(600)).toEqual(DOOR);
  });

  it('steigt mit der Kamera nur noch und wächst dabei', () => {
    const rising = frames.filter(({ offset }) => Number(offset) * 1300 >= 600).map(read);
    for (const [index, { y, scale }] of rising.entries()) {
      const before = rising[index - 1];
      if (!before) continue;
      expect(y).toBeGreaterThanOrEqual(before.y);
      expect(scale).toBeGreaterThanOrEqual(before.scale);
    }
  });
});
