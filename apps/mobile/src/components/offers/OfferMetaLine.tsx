import { Star } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { Text } from '@/components/ui';
import { formatDistance, formatRating } from '@/features/offers/feed-logic';
import type { Offer } from '@/features/offers/types';
import { useT } from '@/lib/i18n/context';
import { colors, fonts, space } from '@/theme';

import { useOfferMeta } from './offer-meta';

/** Eine ruhige Zeile unter dem Titel: „★ 4,8 · Töpferei am Hafen · 1,2 km“. */
export function OfferMetaLine({ offer }: { offer: Offer }) {
  const { locale } = useT();
  const { rating, distance } = useOfferMeta(offer);
  return (
    <View style={styles.row} accessible={false}>
      {rating ? (
        <>
          <Star size={13} color={colors.text.primary} fill={colors.text.primary} />
          <Text variant="subhead" style={styles.rating}>
            {formatRating(rating.average, locale)}
          </Text>
          <Text variant="subhead" color="tertiary">
            ·
          </Text>
        </>
      ) : null}
      <Text variant="subhead" color="tertiary" numberOfLines={1} style={styles.place}>
        {offer.location_name}
      </Text>
      {distance !== null ? (
        <Text variant="subhead" color="tertiary">
          · {formatDistance(distance, locale)}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: space[1] },
  rating: { fontFamily: fonts.bold },
  place: { flexShrink: 1 },
});
