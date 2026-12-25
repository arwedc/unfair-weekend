import { OFFER_CATEGORIES, type OfferCategory } from '@repo/shared';
import { useState, type RefObject } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';

import { Button, Sheet, Text, type SheetRef } from '@/components/ui';
import { offersInCity } from '@/features/offers/cities';
import { countByCategory, filterOffers, toggleCategory } from '@/features/offers/feed-logic';
import { useOfferFilters } from '@/features/offers/filters-context';
import { useOffers } from '@/features/offers/queries';
import { useT } from '@/lib/i18n/context';
import { layout, space } from '@/theme';

import { CategoryTile } from './CategoryTile';

export interface FilterSheetProps {
  sheetRef: RefObject<SheetRef | null>;
}

const COLUMNS = 3;
const GAP = space[3];

/** Je drei Kategorien pro Zeile. */
const CATEGORY_ROWS: OfferCategory[][] = [];
for (let i = 0; i < OFFER_CATEGORIES.length; i += COLUMNS) {
  CATEGORY_ROWS.push(OFFER_CATEGORIES.slice(i, i + COLUMNS));
}

/** Kategorien mit denselben Figuren wie in „Entdecken“. Die Tage stehen schon oben in der Filterzeile. */
export function FilterSheet({ sheetRef }: FilterSheetProps) {
  const { t } = useT();
  const m = t.parts.filter;
  const { filters, setFilters, cityId } = useOfferFilters();
  const { data } = useOffers();
  const { width: windowWidth } = useWindowDimensions();

  // Feste Spaltenbreiten: Im nativen Sheet greifen weder Prozente noch `flex`, die Kacheln wurden
  // dann so breit wie ihr Text und liefen rechts hinaus. Bis gemessen ist, reicht die Schätzung.
  const [gridWidth, setGridWidth] = useState(windowWidth - (layout.screenPaddingX + space[2]) * 2);
  const tileWidth = Math.floor((gridWidth - GAP * (COLUMNS - 1)) / COLUMNS);

  // Entwurf, solange das Sheet offen ist. Erst beim Schließen geht die Auswahl an Feed und
  // Karte. Sonst rendern beide Tabs (inkl. aller Kartennadeln) bei jedem Tipp neu, und das
  // Sheet ruckelt, vor allem beim Zurück auf „Alles zeigen“. null = kein Entwurf.
  const [draft, setDraft] = useState<OfferCategory[] | null>(null);
  const categories = draft ?? filters.categories;
  const draftFilters = { ...filters, categories };

  const cityOffers = offersInCity(data ?? [], cityId);
  // Die Zahlen folgen dem gewählten Tag (und der Suche), nicht der Kategorie.
  const counts = countByCategory(filterOffers(cityOffers, { ...filters, categories: [] }));
  const resultCount = filterOffers(cityOffers, draftFilters).length;

  // Gilt für den Knopf und fürs Wegwischen.
  const apply = () => {
    if (draft !== null) setFilters({ categories: draft });
    setDraft(null);
  };

  return (
    <Sheet
      ref={sheetRef}
      title={m.title}
      onDismiss={apply}
      {...(categories.length > 0
        ? { titleAction: { label: m.showAll, onPress: () => setDraft([]) } }
        : {})}
    >
      <Text variant="subhead" color="secondary">
        {m.multi}
      </Text>
      <View style={styles.grid} onLayout={(event) => setGridWidth(event.nativeEvent.layout.width)}>
        {CATEGORY_ROWS.map((row) => (
          <View key={row.join()} style={styles.row}>
            {row.map((category) => (
              <CategoryTile
                key={category}
                category={category}
                width={tileWidth}
                detail={m.count(counts[category])}
                selected={categories.includes(category)}
                muted={counts[category] === 0}
                // Mehrere gleichzeitig: Jede Kachel schaltet ihre Kategorie an oder aus.
                onPress={() => setDraft(toggleCategory(categories, category))}
              />
            ))}
          </View>
        ))}
      </View>

      <Button
        label={resultCount === 0 ? m.none : m.show(m.count(resultCount))}
        size="lg"
        fullWidth
        disabled={resultCount === 0}
        onPress={() => {
          apply();
          sheetRef.current?.dismiss();
        }}
      />
    </Sheet>
  );
}

const styles = StyleSheet.create({
  grid: { alignSelf: 'stretch', gap: space[5], paddingBottom: space[2] },
  row: { flexDirection: 'row', gap: GAP },
});
