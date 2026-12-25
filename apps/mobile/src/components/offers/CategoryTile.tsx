import type { OfferCategory } from '@repo/shared';
import { useEffect } from 'react';
import { StyleSheet } from 'react-native';
import Animated, {
  interpolateColor,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';

import { CATEGORY_FIGURES, Figure } from '@/components/figures';
import { PressableScale, Text } from '@/components/ui';
import { haptics } from '@/lib/haptics';
import { useT } from '@/lib/i18n/context';
import { arcCorners, colors, fonts, radii, soft, space } from '@/theme';

/** Maße im Feed. In schmaleren Spalten schrumpfen Fläche und Figur gemeinsam. */
export const CATEGORY_TILE_WIDTH = 108;
const STAND_HEIGHT = 116;
const PLANE_HEIGHT = 78;
const FIGURE_WIDTH = 106;

export interface CategoryTileProps {
  category: OfferCategory;
  selected: boolean;
  onPress: () => void;
  width?: number;
  /** Zweite Zeile, z. B. „4 Angebote“. */
  detail?: string;
  /** Zurückgenommen, wenn es in der Kategorie gerade nichts gibt. */
  muted?: boolean;
  accessibilityHint?: string;
}

/**
 * Kategorie zum Antippen: eine Halbfigur, die über ihre Fläche hinausragt. Gewählt: Die Fläche wird
 * golden und die Figur richtet sich auf.
 */
export function CategoryTile({
  category,
  selected,
  onPress,
  width = CATEGORY_TILE_WIDTH,
  detail,
  muted = false,
  accessibilityHint,
}: CategoryTileProps) {
  const { t, labels } = useT();
  const reduceMotion = useReducedMotion();
  const active = useSharedValue(selected ? 1 : 0);
  const scale = width / CATEGORY_TILE_WIDTH;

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
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={[labels.offerCategory[category], detail].filter(Boolean).join(', ')}
      accessibilityState={{ selected }}
      accessibilityHint={accessibilityHint}
      pressedScale={0.95}
      onPress={() => {
        haptics.selection();
        onPress();
      }}
      style={[styles.tile, { width }, muted && !selected && styles.muted]}
    >
      <Animated.View style={[styles.stand, { width, height: STAND_HEIGHT * scale }]}>
        <Animated.View style={[styles.plane, { height: PLANE_HEIGHT * scale }, plane]} />
        <Animated.View style={[styles.figure, pose]}>
          <Figure
            name={CATEGORY_FIGURES[category].figure}
            width={FIGURE_WIDTH * scale}
            plane={false}
          />
        </Animated.View>
      </Animated.View>
      <Text
        variant="subhead"
        numberOfLines={1}
        maxFontSizeMultiplier={1.3}
        style={[styles.label, selected && styles.labelSelected]}
      >
        {t.parts.categoryShort[category]}
      </Text>
      {detail ? (
        <Text
          variant="caption"
          color="secondary"
          numberOfLines={1}
          maxFontSizeMultiplier={1.3}
          style={styles.detail}
        >
          {detail}
        </Text>
      ) : null}
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  tile: { gap: space[2] },
  muted: { opacity: 0.45 },
  stand: { justifyContent: 'flex-end' },
  plane: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    ...arcCorners('md', radii.md),
  },
  // Dreht und wächst vom Boden aus.
  figure: { alignSelf: 'center', transformOrigin: 'bottom' },
  label: { color: colors.text.secondary, fontFamily: fonts.semibold },
  labelSelected: { color: colors.text.primary, fontFamily: fonts.bold },
  detail: { marginTop: -space[1.5] },
});
