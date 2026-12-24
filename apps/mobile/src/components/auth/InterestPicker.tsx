import { OFFER_CATEGORIES, type OfferCategory } from '@repo/shared';
import { Check } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { CATEGORY_FIGURES, Figure } from '@/components/figures';
import { PressableScale, Text } from '@/components/ui';
import { haptics } from '@/lib/haptics';
import { useT } from '@/lib/i18n/context';
import { arcCorners, colors, fonts, MAX_FONT_SCALE, radii, soft, space } from '@/theme';

export interface InterestPickerProps {
  selected: readonly OfferCategory[];
  onToggle: (category: OfferCategory) => void;
}

const STICKER = space[6];

/**
 * Kategorien als Kacheln mit Figuren zum Antippen, z. B. bei der Registrierung.
 * Mehrere gleichzeitig möglich. Gewählt: goldene Fläche und ein Haken in der freien Bogen-Ecke.
 */
export function InterestPicker({ selected, onToggle }: InterestPickerProps) {
  const { labels } = useT();

  return (
    <View style={styles.grid}>
      {OFFER_CATEGORIES.map((category) => {
        const active = selected.includes(category);
        const label = labels.offerCategory[category];
        return (
          <PressableScale
            key={category}
            accessibilityRole="checkbox"
            accessibilityLabel={label}
            accessibilityState={{ checked: active }}
            pressedScale={0.96}
            onPress={() => {
              haptics.selection();
              onToggle(category);
            }}
            style={styles.tile}
          >
            <View style={styles.stand}>
              <View style={[styles.plane, active && styles.planeSelected]} />
              <Figure name={CATEGORY_FIGURES[category].figure} width={118} plane={false} />
            </View>
            <Text
              variant="subhead"
              numberOfLines={2}
              maxFontSizeMultiplier={MAX_FONT_SCALE}
              style={styles.label}
            >
              {label}
            </Text>
            {active ? (
              <View style={styles.sticker}>
                <Check size={14} color={colors.text.inverse} strokeWidth={3} />
              </View>
            ) : null}
          </PressableScale>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', columnGap: space[4], rowGap: space[5] },
  tile: { flexGrow: 1, flexBasis: '40%', gap: space[2] },
  stand: { height: 126, alignItems: 'center', justifyContent: 'flex-end' },
  plane: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: 88,
    backgroundColor: soft.tintStrong,
    ...arcCorners('md', radii.lg),
  },
  planeSelected: { backgroundColor: colors.accent.solid },
  label: { fontFamily: fonts.semibold },
  // Sitzt oben rechts, wo der Bogen Platz lässt.
  sticker: {
    position: 'absolute',
    top: space[8],
    right: 0,
    width: STICKER,
    height: STICKER,
    borderRadius: radii.full,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background.inverse,
  },
});
