import { OFFER_CATEGORIES, type OfferCategory } from '@repo/shared';
import { describe, expect, it } from 'vitest';

import { figureColors } from '../../theme/figure-palette';

import { PIN_GOODS, placeCategory } from './pin-goods';

const at = (...categories: OfferCategory[]) => ({
  offers: categories.map((category) => ({ category })) as never,
});

describe('PIN_GOODS', () => {
  const colors: readonly string[] = Object.values(figureColors);

  it('hat für jede Kategorie einen eigenen Gegenstand', () => {
    const outlines = OFFER_CATEGORIES.map((category) => PIN_GOODS[category].outline);
    expect(new Set(outlines).size).toBe(OFFER_CATEGORIES.length);
  });

  it('besteht aus Pfaden in den Farben der Figuren', () => {
    for (const good of Object.values(PIN_GOODS)) {
      expect(good.outline).toMatch(/^[Mm]/);
      for (const shape of good.shapes) {
        expect(shape.d).toMatch(/^[Mm]/);
        expect(colors).toContain(shape.fill);
      }
    }
  });

  it('misst den Gegenstand ohne den versetzten Schatten der Figur', () => {
    // Das Brot reicht im Raster der Figur von 13 bis 56, der Schatten 6 weiter.
    const [x, , width] = PIN_GOODS.kochen_essen.box;
    expect([x, width]).toEqual([13, 43]);
  });
});

describe('placeCategory', () => {
  it('nimmt die Kategorie des einzigen Angebots', () => {
    expect(placeCategory(at('kochen_essen'))).toBe('kochen_essen');
  });

  it('nimmt bei mehreren Angeboten die häufigste Kategorie', () => {
    expect(placeCategory(at('kochen_essen', 'kultur_events', 'kultur_events'))).toBe(
      'kultur_events',
    );
  });

  it('nimmt bei Gleichstand die des ersten Angebots', () => {
    expect(placeCategory(at('wellness_beauty', 'sport_bewegung'))).toBe('wellness_beauty');
  });

  it('fällt ohne Angebote auf „Sonstiges“ zurück', () => {
    expect(placeCategory(at())).toBe('sonstiges');
  });
});
