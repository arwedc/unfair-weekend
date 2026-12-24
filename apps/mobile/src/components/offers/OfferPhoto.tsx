import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { CATEGORY_FIGURES, Figure } from '@/components/figures';
import type { Offer } from '@/features/offers/types';
import { arcCorners, blocks, radii, type ArcSize } from '@/theme';

import { OfferImage } from './OfferImage';

export interface OfferPhotoProps {
  offer: Pick<Offer, 'cover_image_path' | 'category' | 'free_seats'>;
  /** Größe des Bogens oben rechts. */
  arc?: ArcSize;
  /** Radius der drei kleinen Ecken. */
  corner?: number;
  /** Breite der Figur, wenn es kein Foto gibt. */
  figureWidth?: number;
  priority?: 'low' | 'normal' | 'high';
  style?: StyleProp<ViewStyle>;
}

/**
 * Foto eines Angebots im Bogen-Zuschnitt. Ohne Foto steht dort die Figur der Kategorie auf ihrer
 * Farbfläche. Ausgebuchte Angebote treten zurück, bleiben aber sichtbar.
 */
export function OfferPhoto({
  offer,
  arc = 'lg',
  corner = radii.xl,
  figureWidth = 150,
  priority,
  style,
}: OfferPhotoProps) {
  const look = CATEGORY_FIGURES[offer.category];
  const shape = arcCorners(arc, corner);
  return (
    <View style={[styles.frame, shape, offer.free_seats === 0 && styles.soldOut, style]}>
      {offer.cover_image_path ? (
        <OfferImage path={offer.cover_image_path} priority={priority} style={styles.fill} />
      ) : (
        <View style={[styles.fill, styles.empty, { backgroundColor: blocks[look.block].bg }]}>
          <Figure name={look.figure} width={figureWidth} plane={false} />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { overflow: 'hidden' },
  fill: { flex: 1 },
  empty: { alignItems: 'center', justifyContent: 'flex-end' },
  soldOut: { opacity: 0.5 },
});
