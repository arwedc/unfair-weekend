import { OFFER_CATEGORIES } from '@repo/shared';
import { ScrollView, StyleSheet } from 'react-native';

import { CategoryTile } from '@/components/offers/CategoryTile';
import { toggleCategory } from '@/features/offers/feed-logic';
import { useOfferFilters } from '@/features/offers/filters-context';
import { useT } from '@/lib/i18n/context';
import { layout, space } from '@/theme';

/** Kategorien als Reihe. Mehrere gleichzeitig möglich, ein zweiter Tipp wählt ab. */
export function CategoryRow() {
  const { filters, setFilters } = useOfferFilters();
  const { t } = useT();

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={styles.scroll}
      contentContainerStyle={styles.row}
    >
      {OFFER_CATEGORIES.map((category) => {
        const selected = filters.categories.includes(category);
        return (
          <CategoryTile
            key={category}
            category={category}
            selected={selected}
            accessibilityHint={
              selected ? t.screens.feed.categoryHintOff : t.screens.feed.categoryHintOn
            }
            onPress={() => setFilters({ categories: toggleCategory(filters.categories, category) })}
          />
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  // Köpfe und Schatten ragen aus der Reihe heraus.
  scroll: { overflow: 'visible' },
  row: { paddingHorizontal: layout.screenPaddingX, gap: space[3] },
});
