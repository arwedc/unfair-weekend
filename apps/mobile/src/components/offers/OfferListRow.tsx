import { StyleSheet, View } from 'react-native';

import { Skeleton, Text } from '@/components/ui';
import { offerWhenText } from '@/features/offers/feed-logic';
import type { Offer } from '@/features/offers/types';
import { useT } from '@/lib/i18n/context';
import { arcCorners, colors, radii, space } from '@/theme';

import { OfferPhoto } from './OfferPhoto';
import { OfferPressable } from './OfferPressable';
import { PriceTag } from './PriceTag';

const THUMB = 108;

export interface OfferListRowProps {
  offer: Offer;
  /** Hervorgehoben, z. B. weil die Nadel dazu auf der Karte angetippt wurde. */
  highlighted?: boolean;
  /** Ort weglassen, wenn die ganze Liste zu einem Ort gehört. */
  showPlace?: boolean;
  /** Ersetzt das Öffnen der Angebotsseite. */
  onPress?: () => void;
}

/**
 * Angebot als Zeile für Listen: Foto im Bogen links, rechts Titel, Ort, Zeit und Preisschild.
 * Kompakter als die Karte, damit viele auf einen Blick passen.
 */
export function OfferListRow({
  offer,
  highlighted = false,
  showPlace = true,
  onPress,
}: OfferListRowProps) {
  const { locale } = useT();
  return (
    <OfferPressable
      offer={offer}
      onPress={onPress}
      style={[styles.row, highlighted && styles.rowHighlighted]}
    >
      <OfferPhoto offer={offer} arc="sm" corner={radii.lg} figureWidth={96} style={styles.thumb} />
      <View style={styles.body}>
        <Text variant="headline" numberOfLines={2}>
          {offer.title}
        </Text>
        {showPlace ? (
          <Text variant="footnote" color="secondary" numberOfLines={1}>
            {offer.location_name}
          </Text>
        ) : null}
        <Text variant="footnote" color="secondary" numberOfLines={1}>
          {offerWhenText(offer, undefined, locale)}
        </Text>
        <PriceTag offer={offer} size="sm" style={styles.tag} />
      </View>
    </OfferPressable>
  );
}

export function OfferListRowSkeleton() {
  return (
    <View style={styles.row}>
      <Skeleton width={THUMB} height={THUMB} style={arcCorners('sm', radii.lg)} />
      <View style={styles.body}>
        <Skeleton width="85%" height={18} />
        <Skeleton width="55%" height={14} />
        <Skeleton width="40%" height={14} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: space[4] },
  rowHighlighted: { backgroundColor: colors.background.muted, borderRadius: radii.lg },
  thumb: { width: THUMB, height: THUMB },
  body: { flex: 1, gap: space[0.5] },
  tag: { marginTop: space[1.5] },
});
