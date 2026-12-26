import { describe, expect, it } from 'vitest';
import { paperSpot, steadyMark, tablePoint, type Paper } from './stamp';

const paper: Paper = { center: { x: 200, y: 100 }, width: 100, height: 160, tilt: -5 };

describe('Stempel', () => {
  it('findet die Stelle auf dem schiefen Zettel und wieder zurück', () => {
    expect(paperSpot(paper.center, paper)).toEqual({ x: 50, y: 50 });
    for (const spot of [
      { x: 1, y: 2 },
      { x: 62, y: 70 },
      { x: 99, y: 3 },
    ]) {
      const found = paperSpot(tablePoint(spot, paper), paper);
      expect(found?.x).toBeCloseTo(spot.x);
      expect(found?.y).toBeCloseTo(spot.y);
    }
  });

  it('beachtet die Schieflage: Oben ist der Zettel nach links gekippt', () => {
    expect(tablePoint({ x: 50, y: 0 }, paper).x).toBeLessThan(paper.center.x);
    expect(tablePoint({ x: 50, y: 100 }, paper).x).toBeGreaterThan(paper.center.x);
  });

  it('daneben ist daneben', () => {
    expect(paperSpot({ x: 100, y: 100 }, paper)).toBeNull();
    expect(paperSpot({ x: 200, y: 190 }, paper)).toBeNull();
  });

  it('eine Nummer hat immer denselben Abdruck, die nächste einen anderen', () => {
    expect(steadyMark(42)).toEqual(steadyMark(42));
    expect(steadyMark(42)).not.toEqual(steadyMark(43));
    for (let number = 1; number < 200; number += 1) {
      const { x, y, turn } = steadyMark(number);
      expect(x).toBeGreaterThanOrEqual(62);
      expect(x).toBeLessThanOrEqual(74);
      expect(y).toBeGreaterThanOrEqual(62);
      expect(y).toBeLessThanOrEqual(72);
      expect(Math.abs(turn)).toBeLessThanOrEqual(22);
    }
  });
});
