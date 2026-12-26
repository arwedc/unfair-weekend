import { describe, expect, it } from 'vitest';
import { logoMark, logoMarkSmall, logoWordmark } from './logo';

/** Punkte, durch die ein Pfad läuft. Die Pfade nutzen nur M, L, C und Z, alles absolut. */
function points(path: string): { x: number; y: number }[] {
  return [...path.matchAll(/[MLC][^MLCZ]*/g)].map(([segment]) => {
    const [x = NaN, y = NaN] = segment.slice(1).trim().split(/\s+/).slice(-2).map(Number);
    return { x, y };
  });
}

describe('Logo', () => {
  it.each([
    ['Zeichen', logoMark],
    ['kleines Zeichen', logoMarkSmall],
    ['Schriftzug', logoWordmark],
  ])('%s füllt seine Zeichenfläche aus, ohne angeschnitten zu sein', (_name, logo) => {
    const { width, height, ...parts } = logo;
    const all = Object.values(parts).flatMap(points);
    const xs = all.map(({ x }) => x);
    const ys = all.map(({ y }) => y);
    // Bis zu zwei Einheiten Luft: Zwischen zwei Punkten steht eine Rundung etwas weiter vor.
    for (const [value, edge] of [
      [Math.min(...xs), 0],
      [Math.min(...ys), 0],
      [Math.max(...xs), width],
      [Math.max(...ys), height],
    ] as const) {
      expect(Math.abs(value - edge)).toBeLessThanOrEqual(2);
    }
  });
});
