import { describe, expect, it } from 'vitest';
import { OFFER_CATEGORIES } from '@repo/shared';
import { BASKET_SPOTS } from './basket';

describe('BASKET_SPOTS', () => {
  it('hat für jede Kategorie einen Platz über dem Rand der Kiepe', () => {
    expect(BASKET_SPOTS).toHaveLength(OFFER_CATEGORIES.length);
    for (const { x, y, angle, scale } of BASKET_SPOTS) {
      expect(Math.abs(x)).toBeLessThan(40);
      expect(y).toBeGreaterThan(85);
      expect(y).toBeLessThan(110);
      expect(Math.abs(angle)).toBeLessThan(25);
      expect(scale).toBeCloseTo(0.56);
    }
  });
});
