import { formatPrice, isFewSeatsLeft, seatsLabel } from '@repo/shared';
import { useRouter } from 'expo-router';
import { StyleSheet, View, type ViewStyle } from 'react-native';

import { OfferPhoto } from '@/components/offers/OfferPhoto';
import { PriceTag } from '@/components/offers/PriceTag';
import { Badge, PressableScale, Text } from '@/components/ui';
import { offerWhenText } from '@/features/offers/feed-logic';
import type { Offer } from '@/features/offers/types';
import { useT } from '@/lib/i18n/context';
import { colors, radii, radius, shadow, space } from '@/theme';

export const MAP_TILE_HEIGHT = 128;
/** Kantenlänge des Fotos in der Kachel. */
export const MAP_TILE_IMAGE = MAP_TILE_HEIGHT - space[2] * 2;
/** So weit ragen die Nachbarkacheln links und rechts ins Bild (zeigt: hier kann man wischen). */
export const MAP_TILE_SIDE = space[6];
/** Luft über und unter der Kachel, damit ihr Schatten Platz hat und nicht als graue Kante abreißt. */
export const MAP_TILE_AIR = space[5];

/** Rahmen der Kacheln über der Karte (Angebot und Ort). */
export const mapTileStyle: ViewStyle = {
  height: MAP_TILE_HEIGHT,
  flexDirection: 'row',
  gap: space[3],
  padding: space[2],
  borderRadius: radius.card,
  borderCurve: 'continuous',
  backgroundColor: colors.surface.raised,
  // Weicher, kurzer Schatten: passt in die Luft der Liste und bildet keinen grauen Balken.
  boxShadow: shadow.card,
  borderWidth: StyleSheet.hairlineWidth,
  borderColor: colors.border.subtle,
};

export interface MapOfferTileProps {
  offer: Offer;
  width: number;
  /** z. B. „2 von 7“ für Screenreader. */
  position: string;
}

/** Kleine Angebotskachel über der Karte: Foto links, das Wichtigste rechts. Tippen öffnet das Angebot. */
export function MapOfferTile({ offer, width, position }: MapOfferTileProps) {
  const router = useRouter();
  const { t, locale } = useT();
  const when = offerWhenText(offer, undefined, locale);
  const fewSeats = isFewSeatsLeft(offer.free_seats);

  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={[
        offer.title,
        offer.location_name,
        when,
        t.parts.card.priceAria(
          formatPrice(offer.deal_price_cents, { locale }),
          formatPrice(offer.original_price_cents, { locale }),
        ),
        t.parts.card.cheaper(offer.discount_percent),
        seatsLabel(offer.free_seats, locale),
        position,
      ].join(', ')}
      accessibilityHint={t.parts.card.openSwipeHint}
      pressedScale={0.98}
      onPress={() => router.push({ pathname: '/angebot/[id]', params: { id: offer.id } })}
      style={[mapTileStyle, { width }]}
    >
      <View>
        <OfferPhoto
          offer={offer}
          arc="sm"
          corner={radii.md}
          figureWidth={96}
          priority="high"
          style={styles.image}
        />
        {fewSeats ? (
          <Badge
            label={t.parts.card.fewSeats(offer.free_seats)}
            variant="neutral"
            style={styles.badge}
          />
        ) : null}
      </View>

      <View style={styles.body}>
        <Text variant="headline" numberOfLines={2}>
          {offer.title}
        </Text>
        <Text variant="caption" color="secondary" numberOfLines={1}>
          {offer.location_name}
        </Text>
        <Text variant="caption" color="secondary" numberOfLines={1}>
          {when}
        </Text>
        <PriceTag offer={offer} size="sm" style={styles.tag} />
      </View>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  image: { width: MAP_TILE_IMAGE, height: MAP_TILE_IMAGE },
  body: { flex: 1, justifyContent: 'center', gap: space[0.5], paddingRight: space[1] },
  badge: { position: 'absolute', left: space[1.5], bottom: space[1.5] },
  tag: { marginTop: space[1] },
});
