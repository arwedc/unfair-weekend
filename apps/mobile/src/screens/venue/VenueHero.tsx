import type { OfferCategory } from '@repo/shared';
import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, View, type ViewStyle } from 'react-native';
import Animated, {
  Extrapolation,
  interpolate,
  useAnimatedStyle,
  type SharedValue,
} from 'react-native-reanimated';

import { CATEGORY_FIGURES, Figure } from '@/components/figures';
import { ImageGallery } from '@/components/offers/ImageGallery';
import { useT } from '@/lib/i18n/context';
import { arc, blocks, colors, space } from '@/theme';

/** Höhe des Fotos im Verhältnis zur Breite: hoch genug, dass es die Seite eröffnet. */
const RATIO = 0.98;
/** Mindesthöhe des Fotos, bevor es beim Scrollen ganz aus dem Bild läuft. */
const COLLAPSED = space[20] + space[10];

export function venueHeroHeight(width: number): number {
  return Math.round(width * RATIO);
}

export interface VenueHeroProps {
  paths: readonly string[];
  title: string;
  /** Ohne Foto steht hier die Figur der Kategorie auf ihrer Farbfläche. */
  category: OfferCategory;
  width: number;
  topInset: number;
  scrollY: SharedValue<number>;
}

/**
 * Fotos mit Bogen unten rechts, wie die goldene Bühne in „Entdecken“. Sie schrumpfen beim Scrollen
 * und laufen danach mit dem Inhalt nach oben heraus. Die Galerie liegt im Scroll-Inhalt und wird
 * per translateY oben gehalten: Senkrechtes Wischen scrollt die Seite, waagerechtes die Bilder.
 */
export function VenueHero({ paths, title, category, width, topInset, scrollY }: VenueHeroProps) {
  const { t } = useT();
  const v = t.screens.venue;
  const look = CATEGORY_FIGURES[category];
  const height = venueHeroHeight(width);
  const min = topInset + COLLAPSED;
  const collapseAt = height - min;

  const style = useAnimatedStyle(() => ({
    height: interpolate(
      scrollY.get(),
      [-height, 0, collapseAt],
      [height * 2, height, min],
      Extrapolation.CLAMP,
    ),
    transform: [
      {
        translateY: interpolate(
          scrollY.get(),
          [-height, collapseAt],
          [-height, collapseAt],
          Extrapolation.CLAMP,
        ),
      },
    ],
  }));

  return (
    <Animated.View style={[styles.hero, style]}>
      {paths.length > 0 ? (
        <ImageGallery
          paths={paths}
          title={title}
          width={width}
          fill
          labels={{
            gallery: v.imageGalleryLabel,
            image: v.imageLabel,
            singleImage: v.singleImageLabel,
          }}
        />
      ) : (
        <View style={[styles.empty, { backgroundColor: blocks[look.block].bg }]}>
          <Figure name={look.figure} width={width * 0.66} plane={false} />
        </View>
      )}
      {/* Leichter Schatten oben, damit die weiße Statusleiste auch auf hellen Fotos lesbar ist. */}
      <LinearGradient
        pointerEvents="none"
        colors={[colors.surface.overlay, 'transparent']}
        style={[styles.shade, { height: topInset + space[10] } satisfies ViewStyle]}
      />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  hero: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    overflow: 'hidden',
    borderBottomRightRadius: arc.xl,
    backgroundColor: colors.background.muted,
  },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'flex-end' },
  shade: { position: 'absolute', top: 0, left: 0, right: 0, opacity: 0.7 },
});
