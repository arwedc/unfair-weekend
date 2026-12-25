/**
 * Was auf einer Kartennadel zu sehen ist: ein Gegenstand aus der Kiepe je Kategorie, derselbe wie in
 * „Deine Kiepe“ im Profil. Die Karte läuft in einer WebView und kann keine React-Komponenten
 * zeichnen, deshalb stehen hier die Flächen selbst (Raster der Figuren, siehe `scripts/figures`).
 */
import { OFFER_CATEGORIES, type OfferCategory } from '@repo/shared';

import { figureColors } from '../../theme/figure-palette';
import { CATEGORY_FIGURES } from '../figures/category-figures';
import { FIGURES } from '../figures/figures.generated';
import type { FigureData } from '../figures/types';
import type { OfferPlace } from '../offers/feed-logic';

export interface PinGood {
  /** Platz des Gegenstands ohne Schatten: x, y, Breite, Höhe. */
  box: readonly [number, number, number, number];
  /** Neigung in Grad: Langes liegt schräg im Kopf der Nadel, Stehendes nur leicht gekippt. */
  tilt: number;
  /** Umriss aller Flächen, für den weißen Rand wie bei einem Aufkleber. */
  outline: string;
  shapes: readonly { d: string; fill: string }[];
}

const TILT = 38;
/** Die Ente im Handtuch bleibt fast aufrecht. */
const UPRIGHT: Partial<Record<OfferCategory, number>> = { wellness_beauty: 12 };

function pinGood(category: OfferCategory): PinGood {
  const figure: FigureData = FIGURES[CATEGORY_FIGURES[category].good];
  const [x = 0, y = 0, w = 0, h = 0] = figure.bounds;
  const [dx = 0, dy = 0] = figure.ghostOffset;
  return {
    // Die Maße der Figur enthalten den versetzten Schatten, die Nadel bringt ihren eigenen mit.
    box: [x - Math.min(0, dx), y - Math.min(0, dy), w - Math.abs(dx), h - Math.abs(dy)],
    tilt: UPRIGHT[category] ?? TILT,
    outline: figure.layers.map((layer) => layer.ghost).join(''),
    shapes: figure.layers.flatMap((layer) =>
      layer.shapes.map((shape) => ({ d: shape.d, fill: figureColors[shape.fill] })),
    ),
  };
}

export const PIN_GOODS = Object.fromEntries(
  OFFER_CATEGORIES.map((category) => [category, pinGood(category)]),
) as Record<OfferCategory, PinGood>;

/**
 * Kategorie einer Nadel. Liegen an einer Adresse mehrere Angebote, gewinnt die häufigste
 * Kategorie, bei Gleichstand die des ersten Angebots.
 */
export function placeCategory(place: Pick<OfferPlace, 'offers'>): OfferCategory {
  const counts = new Map<OfferCategory, number>();
  let best: OfferCategory | null = null;
  for (const offer of place.offers) {
    const next = (counts.get(offer.category) ?? 0) + 1;
    counts.set(offer.category, next);
    if (best === null || next > (counts.get(best) ?? 0)) best = offer.category;
  }
  return best !== null && OFFER_CATEGORIES.includes(best) ? best : 'sonstiges';
}
