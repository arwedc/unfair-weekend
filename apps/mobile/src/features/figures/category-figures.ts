import type { OfferCategory } from '@repo/shared';

import type { Block } from '@/theme';

import type { FIGURES } from './figures.generated';

type FigureName = keyof typeof FIGURES;

interface CategoryLook {
  /** Halbfigur für die Kategorie-Kacheln und Angebote ohne Foto. */
  figure: FigureName;
  /** Gegenstand aus der Kiepe: auf den Nadeln der Karte und nach dem Erlebnis in „Deine Kiepe“. */
  good: FigureName;
  /** Farbfläche, wenn ein Angebot kein Foto hat. */
  block: Block;
}

/** Figur, Gegenstand und Farbe je Kategorie. */
export const CATEGORY_FIGURES = {
  kochen_essen: { figure: 'kochen', good: 'wareKochen', block: 'gold' },
  sport_bewegung: { figure: 'sport', good: 'wareSport', block: 'coral' },
  kreativ_workshops: { figure: 'kreativ', good: 'wareKreativ', block: 'gold' },
  wellness_beauty: { figure: 'wellness', good: 'wareWellness', block: 'gold' },
  kultur_events: { figure: 'kultur', good: 'wareKultur', block: 'sky' },
  sonstiges: { figure: 'sonstiges', good: 'wareSonstiges', block: 'gold' },
} as const satisfies Record<OfferCategory, CategoryLook>;
