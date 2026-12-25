import { ChefHat, Drama, Dumbbell, Palette, Shapes, Sparkles, type LucideIcon } from 'lucide-react';
import type { OfferCategory } from '@repo/shared';

interface CategoryLook {
  icon: LucideIcon;
  tint: string;
  /** Nur für Karten im Stil der App, die ohne Foto ein Emoji zeigen. */
  emoji: string;
}

/** Icon, Farbton und Emoji je Kategorie, gleich wie in der App (`category-icons`, `-emojis`). */
export const CATEGORY_LOOK: Record<OfferCategory, CategoryLook> = {
  kochen_essen: { icon: ChefHat, tint: 'bg-tint-peach text-tint-peach-ink', emoji: '🍝' },
  sport_bewegung: { icon: Dumbbell, tint: 'bg-tint-mint text-tint-mint-ink', emoji: '🏋️' },
  kreativ_workshops: { icon: Palette, tint: 'bg-tint-lilac text-tint-lilac-ink', emoji: '🎨' },
  wellness_beauty: { icon: Sparkles, tint: 'bg-tint-pink text-tint-pink-ink', emoji: '💆' },
  kultur_events: { icon: Drama, tint: 'bg-tint-sky text-tint-sky-ink', emoji: '🎭' },
  sonstiges: { icon: Shapes, tint: 'bg-tint-lemon text-tint-lemon-ink', emoji: '✨' },
};

/** Farbige Kachel mit dem Icon der Kategorie. Der Name steht als Text daneben. */
export function CategoryTile({
  category,
  className = 'size-11 rounded-[14px]',
  iconClassName = 'size-5',
}: {
  category: OfferCategory;
  className?: string;
  iconClassName?: string;
}) {
  const { icon: Icon, tint } = CATEGORY_LOOK[category];
  return (
    <span aria-hidden className={`grid shrink-0 place-items-center ${tint} ${className}`}>
      <Icon className={iconClassName} />
    </span>
  );
}

/** Kachel mit Namen, z. B. auf der Startseite. */
export function CategoryChip({ category, label }: { category: OfferCategory; label: string }) {
  return (
    <span className="inline-flex items-center gap-3 rounded-card border border-border-subtle bg-surface-default py-2 pl-2 pr-5 text-body-strong text-text-primary">
      <CategoryTile category={category} />
      {label}
    </span>
  );
}
