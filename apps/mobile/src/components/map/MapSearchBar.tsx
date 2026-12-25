import type { OfferCategory } from '@repo/shared';
import { Check, Search, X } from 'lucide-react-native';
import { useRef, useState, type ReactNode } from 'react';
import { Keyboard, Pressable, StyleSheet, View, type TextInputInstance } from 'react-native';
import Animated, { FadeIn, FadeOut, ReduceMotion } from 'react-native-reanimated';

import { GoodSticker } from '@/components/figures';
import { Input, PressableScale, Text } from '@/components/ui';
import { categorySuggestions, toggleCategory } from '@/features/offers/feed-logic';
import { useOfferFilters } from '@/features/offers/filters-context';
import { haptics } from '@/lib/haptics';
import { useT } from '@/lib/i18n/context';
import { arcCorners, colors, duration, layout, shadow, space } from '@/theme';

export interface MapSearchBarProps {
  /** Die Filterleiste darunter. Sie verschwindet, solange gesucht wird. */
  children?: ReactNode;
}

/** Die goldene Scheibe darin ist gut 30 groß, der Gegenstand ragt darüber hinaus. */
const GOOD_SIZE = 48;

const fade = {
  entering: FadeIn.duration(duration.fast).reduceMotion(ReduceMotion.System),
  exiting: FadeOut.duration(duration.fast).reduceMotion(ReduceMotion.System),
};

/**
 * Suchleiste über der Karte. Beim Antippen schlägt sie Kategorien vor (mit denselben Gegenständen
 * wie auf den Nadeln) und blendet die Filterleiste aus. Das Kreuz am Ende leert die Suche und
 * schließt sie wieder.
 * Nutzt denselben Filterstand wie der Feed (Suchtext und Kategorie).
 */
export function MapSearchBar({ children }: MapSearchBarProps) {
  const { filters, setFilters } = useOfferFilters();
  const { t, locale, labels } = useT();
  const m = t.parts.map;
  const input = useRef<TextInputInstance>(null);
  const [searching, setSearching] = useState(false);
  const suggestions = searching ? categorySuggestions(filters.query, locale) : [];

  const closeSearch = () => {
    setFilters({ query: '' });
    input.current?.blur();
    Keyboard.dismiss();
    setSearching(false);
  };

  const pickCategory = (category: OfferCategory) => {
    haptics.selection();
    // Kategorie an- oder abwählen; der getippte Text weicht, sonst filtert beides gleichzeitig.
    // Die Vorschläge bleiben offen, damit man mehrere Kategorien wählen kann.
    setFilters({ categories: toggleCategory(filters.categories, category), query: '' });
  };

  return (
    <View style={styles.container} pointerEvents="box-none">
      <View style={styles.inset}>
        <Input
          ref={input}
          shape="pill"
          elevated
          icon={Search}
          placeholder={m.searchPlaceholder}
          accessibilityLabel={m.search}
          value={filters.query}
          onChangeText={(query) => setFilters({ query })}
          trailing={
            searching || filters.query !== '' ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={m.closeSearch}
                onPress={closeSearch}
                hitSlop={12}
                style={styles.close}
              >
                <X size={22} color={colors.text.tertiary} strokeWidth={2.25} />
              </Pressable>
            ) : null
          }
          onFocus={() => setSearching(true)}
          onBlur={() => setSearching(false)}
          returnKeyType="search"
          autoCorrect={false}
        />

        {suggestions.length > 0 ? (
          <Animated.View {...fade} style={styles.suggestions}>
            {suggestions.map((category) => {
              const active = filters.categories.includes(category);
              return (
                <PressableScale
                  key={category}
                  accessibilityRole="button"
                  accessibilityLabel={m.categoryAria(labels.offerCategory[category])}
                  accessibilityState={{ selected: active }}
                  pressedScale={0.99}
                  onPress={() => pickCategory(category)}
                  style={styles.suggestion}
                >
                  <GoodSticker category={category} size={GOOD_SIZE} />
                  <Text variant="bodyStrong" style={styles.suggestionLabel}>
                    {labels.offerCategory[category]}
                  </Text>
                  {active ? (
                    <Check size={20} color={colors.accent.strong} strokeWidth={2.5} />
                  ) : null}
                </PressableScale>
              );
            })}
          </Animated.View>
        ) : null}
      </View>

      {/* Während der Suche nur Suchfeld und Vorschläge, die Filterleiste macht Platz. */}
      {!searching && children ? <Animated.View {...fade}>{children}</Animated.View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: space[2] },
  inset: { paddingHorizontal: layout.screenPaddingX },
  close: { width: 28, height: 28, alignItems: 'center', justifyContent: 'center' },
  suggestions: {
    marginTop: space[2],
    paddingVertical: space[2],
    ...arcCorners('md'),
    borderCurve: 'continuous',
    backgroundColor: colors.surface.raised,
    boxShadow: shadow.floating,
  },
  suggestion: {
    minHeight: layout.minTouchTarget + space[2],
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[2],
    paddingLeft: space[2],
    paddingRight: space[5],
  },
  suggestionLabel: { flex: 1 },
});
