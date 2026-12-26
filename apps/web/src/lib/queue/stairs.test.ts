import { describe, expect, it } from 'vitest';
import { along, zigzag } from './stairs';

const stairs = zigzag({ left: 0, right: 30, bottom: 100, top: 0, landing: 60 }, 2);

describe('zigzag', () => {
  it('wechselt die Seite und endet am Turm', () => {
    expect(stairs).toEqual([
      [0, 100],
      [30, 50],
      [0, 0],
      [60, 0],
    ]);
  });
});

describe('along', () => {
  it('beginnt am Boden und endet oben', () => {
    expect(along(stairs, 0)).toEqual({ at: [0, 100], path: [[0, 100]] });
    for (const progress of [1, 7]) {
      expect(along(stairs, progress).at[0]).toBeCloseTo(60);
      expect(along(stairs, progress).at[1]).toBeCloseTo(0);
    }
  });

  it('bleibt auf halber Strecke auf der Treppe stehen', () => {
    const { at, path } = along(
      [
        [0, 0],
        [10, 0],
        [10, 10],
      ],
      0.75,
    );
    expect(at).toEqual([10, 5]);
    expect(path).toEqual([
      [0, 0],
      [10, 0],
      [10, 5],
    ]);
  });
});
