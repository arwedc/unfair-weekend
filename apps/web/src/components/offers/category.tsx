import type { OfferCategory } from '@repo/shared';
import { Drawing } from '@/components/figures/figure';
import {
  GOODS,
  kochen,
  kreativ,
  kultur,
  sonstiges,
  sport,
  wellness,
  type FigureData,
} from '@/components/figures/figures.generated';

interface CategoryLook {
  /** Steht, wo ein Foto fehlt, und auf der Startseite. */
  figure: FigureData;
  /** Farbfläche hinter der Figur. */
  block: string;
}

/** Figur und Farbe je Kategorie, gleich wie in der App (`CATEGORY_FIGURES`). */
export const CATEGORY_LOOK: Record<OfferCategory, CategoryLook> = {
  kochen_essen: { figure: kochen, block: 'bg-block-gold' },
  sport_bewegung: { figure: sport, block: 'bg-block-coral' },
  kreativ_workshops: { figure: kreativ, block: 'bg-block-gold' },
  wellness_beauty: { figure: wellness, block: 'bg-block-gold' },
  kultur_events: { figure: kultur, block: 'bg-block-sky' },
  sonstiges: { figure: sonstiges, block: 'bg-block-gold' },
};

/**
 * Ware aus der Kiepe als Aufkleber: Brot für Kochen, Schläger für Sport … Dieselben Waren stecken
 * in der App auf der Karte. Der Name der Kategorie steht als Text daneben.
 */
export function CategoryTile({
  category,
  className = 'size-13',
}: {
  category: OfferCategory;
  className?: string;
}) {
  return <Drawing image={GOODS[category]} className={`shrink-0 select-none ${className}`} />;
}
