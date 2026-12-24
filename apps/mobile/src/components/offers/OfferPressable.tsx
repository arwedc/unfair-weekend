import { formatPrice, seatsLabel } from '@repo/shared';
import { useRouter } from 'expo-router';
import type { ReactNode } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';

import { PressableScale } from '@/components/ui';
import { formatDistance, formatRating, offerWhenText } from '@/features/offers/feed-logic';
import type { Offer } from '@/features/offers/types';
import { useT } from '@/lib/i18n/context';

import { useOfferMeta } from './offer-meta';

export interface OfferPressableProps {
  offer: Offer;
  children: ReactNode;
  /** Steht für Screenreader vor dem Titel, z. B. „Deal des Tages“ oder „Platz 1“. */
  prefix?: string;
  /** Wird nach dem Tippen zusätzlich aufgerufen, z. B. um ein Sheet zu schließen. */
  onOpen?: () => void;
  /** Ersetzt das Öffnen der Angebotsseite, z. B. um auf derselben Seite zu wechseln. */
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
}

/**
 * Tippfläche jeder Angebots-Darstellung (Karte, Rangliste, Kachel, Zeile): öffnet das Angebot
 * und liest es überall gleich vor, egal wie wenig sichtbar auf der Kachel steht.
 */
export function OfferPressable({
  offer,
  children,
  prefix,
  onOpen,
  onPress,
  style,
}: OfferPressableProps) {
  const router = useRouter();
  const { t, labels, locale } = useT();
  const { rating, distance } = useOfferMeta(offer);

  const label = [
    prefix,
    offer.title,
    labels.offerCategory[offer.category],
    offerWhenText(offer, undefined, locale),
    offer.location_name,
    t.parts.card.priceAria(
      formatPrice(offer.deal_price_cents, { locale }),
      formatPrice(offer.original_price_cents, { locale }),
    ),
    t.parts.card.cheaper(offer.discount_percent),
    rating
      ? t.parts.card.ratingAria(formatRating(rating.average, locale), rating.count)
      : undefined,
    distance !== null ? t.parts.card.distanceAria(formatDistance(distance, locale)) : undefined,
    seatsLabel(offer.free_seats, locale),
  ]
    .filter(Boolean)
    .join(', ');

  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={t.parts.card.openHint}
      pressedScale={0.98}
      onPress={() => {
        onOpen?.();
        if (onPress) onPress();
        else router.push({ pathname: '/angebot/[id]', params: { id: offer.id } });
      }}
      style={style}
    >
      {children}
    </PressableScale>
  );
}
