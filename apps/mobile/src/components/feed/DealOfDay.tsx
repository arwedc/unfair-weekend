import { StyleSheet, useWindowDimensions, View } from 'react-native';

import { OfferHeart } from '@/components/favorites/OfferHeart';
import { Figure } from '@/components/figures';
import { OfferMetaLine } from '@/components/offers/OfferMetaLine';
import { OfferPhoto } from '@/components/offers/OfferPhoto';
import { OfferPressable } from '@/components/offers/OfferPressable';
import { PriceTag } from '@/components/offers/PriceTag';
import { Text } from '@/components/ui';
import { offerWhenText } from '@/features/offers/feed-logic';
import type { Offer } from '@/features/offers/types';
import { useT } from '@/lib/i18n/context';
import { arc, colors, layout, space } from '@/theme';

/** So weit ragt das Foto unten aus der goldenen Fläche. */
const PHOTO_DROP = 96;

/** „Deal des Tages“: Die Ausruferin steht auf einer goldenen Fläche, das Foto schiebt sich darüber. */
export function DealOfDay({ offer }: { offer: Offer }) {
  const { t, locale } = useT();
  const { width } = useWindowDimensions();

  return (
    <OfferPressable offer={offer} prefix={t.parts.card.dealOfDay} style={styles.wrap}>
      <View style={styles.stage}>
        <View style={styles.plane} />
        <Text
          variant="title1"
          accessibilityRole="header"
          maxFontSizeMultiplier={1.2}
          style={[styles.title, { width: width * 0.42 }]}
        >
          {t.parts.card.dealOfDay}
        </Text>
        <Figure name="megafon" width={196} plane={false} style={styles.figure} />
      </View>

      <View style={styles.photoWrap}>
        <OfferPhoto offer={offer} arc="lg" figureWidth={230} priority="high" style={styles.photo} />
        <OfferHeart locationId={offer.location_id} name={offer.location_name} />
        <PriceTag offer={offer} size="lg" style={styles.tag} />
      </View>

      <View style={styles.body}>
        <Text variant="title3" numberOfLines={2}>
          {offer.title}
        </Text>
        <Text variant="subhead" color="secondary" numberOfLines={1}>
          {offerWhenText(offer, undefined, locale)}
        </Text>
        <OfferMetaLine offer={offer} />
      </View>
    </OfferPressable>
  );
}

const TAG_OVERHANG = space[4];

const styles = StyleSheet.create({
  wrap: { paddingTop: space[6] },
  stage: { height: 176, justifyContent: 'flex-end' },
  plane: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: -PHOTO_DROP,
    backgroundColor: colors.accent.solid,
    borderTopRightRadius: arc.xl,
  },
  title: {
    position: 'absolute',
    left: layout.screenPaddingX,
    top: space[6],
  },
  figure: { position: 'absolute', right: space[5], bottom: -space[2] },
  photoWrap: { marginHorizontal: layout.screenPaddingX },
  photo: { width: '100%', aspectRatio: 4 / 3 },
  tag: { position: 'absolute', left: space[4], bottom: -TAG_OVERHANG },
  body: {
    paddingHorizontal: layout.screenPaddingX,
    paddingTop: TAG_OVERHANG + space[3],
    gap: space[0.5],
  },
});
