import { OFFER_CATEGORIES } from '@repo/shared';
import { useEffect } from 'react';
import { ScrollView, StyleSheet } from 'react-native';
import Animated, {
  interpolateColor,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';

import { CATEGORY_FIGURES, Figure } from '@/components/figures';
import { PressableScale, Text } from '@/components/ui';
import { toggleCategory } from '@/features/offers/feed-logic';
import { useOfferFilters } from '@/features/offers/filters-context';
import { haptics } from '@/lib/haptics';
import { useT } from '@/lib/i18n/context';
import { arcCorners, colors, fonts, layout, radii, soft, space } from '@/theme';

const TILE_WIDTH = 108;
const PLANE_HEIGHT = 78;
const FIGURE_WIDTH = 106;

/**
 * Kategorien zum Antippen: Halbfiguren, die über ihre Fläche hinausragen. Mehrere gleichzeitig
 * möglich, ein zweiter Tipp wählt ab. Gewählt: Die Fläche wird golden und die Figur richtet sich auf.
 */
export function CategoryRow() {
  const { filters, setFilters } = useOfferFilters();
  const { t, labels } = useT();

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
          <PressableScale
            key={category}
            accessibilityRole="button"
            accessibilityLabel={labels.offerCategory[category]}
            accessibilityState={{ selected }}
            accessibilityHint={
              selected ? t.screens.feed.categoryHintOff : t.screens.feed.categoryHintOn
            }
            pressedScale={0.95}
            onPress={() => {
              haptics.selection();
              setFilters({ categories: toggleCategory(filters.categories, category) });
            }}
            style={styles.tile}
          >
            <Stand selected={selected} figure={CATEGORY_FIGURES[category].figure} />
            <Text
              variant="subhead"
              numberOfLines={1}
              maxFontSizeMultiplier={1.3}
              style={[styles.label, selected && styles.labelSelected]}
            >
              {t.parts.categoryShort[category]}
            </Text>
          </PressableScale>
        );
      })}
    </ScrollView>
  );
}

function Stand({
  selected,
  figure,
}: {
  selected: boolean;
  figure: (typeof CATEGORY_FIGURES)[keyof typeof CATEGORY_FIGURES]['figure'];
}) {
  const reduceMotion = useReducedMotion();
  const active = useSharedValue(selected ? 1 : 0);

  useEffect(() => {
    const target = selected ? 1 : 0;
    active.set(reduceMotion ? target : withSpring(target, { damping: 14, stiffness: 220 }));
  }, [active, reduceMotion, selected]);

  const plane = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(active.get(), [0, 1], [soft.tintStrong, colors.accent.solid]),
  }));
  const pose = useAnimatedStyle(() => ({
    transform: [{ scale: 1 + 0.06 * active.get() }],
  }));

  return (
    <Animated.View style={styles.stand}>
      <Animated.View style={[styles.plane, plane]} />
      <Animated.View style={[styles.figure, pose]}>
        <Figure name={figure} width={FIGURE_WIDTH} plane={false} />
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  // Köpfe und Schatten ragen aus der Reihe heraus.
  scroll: { overflow: 'visible' },
  row: { paddingHorizontal: layout.screenPaddingX, gap: space[3] },
  tile: { width: TILE_WIDTH, gap: space[2] },
  stand: { width: TILE_WIDTH, height: 116, justifyContent: 'flex-end' },
  plane: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: PLANE_HEIGHT,
    ...arcCorners('md', radii.md),
  },
  // Dreht und wächst vom Boden aus.
  figure: { alignSelf: 'center', transformOrigin: 'bottom' },
  label: { color: colors.text.secondary, fontFamily: fonts.semibold },
  labelSelected: { color: colors.text.primary, fontFamily: fonts.bold },
});
