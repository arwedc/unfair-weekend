import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { OfferHeart } from '@/components/favorites/OfferHeart';
import { Badge, Skeleton, Text } from '@/components/ui';
import { offerBadges, offerWhenText, type OfferBadge } from '@/features/offers/feed-logic';
import type { Offer } from '@/features/offers/types';
import { useT } from '@/lib/i18n/context';
import { arcCorners, badge, space } from '@/theme';

import { OfferMetaLine } from './OfferMetaLine';
import { OfferPhoto } from './OfferPhoto';
import { OfferPressable } from './OfferPressable';
import { PriceTag } from './PriceTag';

export interface OfferCardProps {
  offer: Offer;
  /** „compact“ für Karussells, „large“ für die Liste. */
  variant?: 'large' | 'compact';
  /** Wird nach dem Tippen zusätzlich aufgerufen, z. B. um ein Sheet zu schließen. */
  onOpen?: () => void;
  priority?: 'low' | 'normal' | 'high';
  style?: StyleProp<ViewStyle>;
}

export const COMPACT_CARD_WIDTH = 268;

/**
 * Höchstens ein Hinweis auf dem Foto, das stärkste Kaufsignal zuerst:
 * ausgebucht > knappe Plätze > startet bald. Den Rabatt zeigt das Preisschild.
 */
const BADGE_PRIORITY: Record<OfferBadge['variant'], number> = {
  soldOut: 0,
  neutral: 1,
  urgent: 2,
  deal: 9,
};

/** Der wichtigste Hinweis eines Angebots oder keiner. */
export function useTopBadge(offer: Offer): OfferBadge | undefined {
  const { locale } = useT();
  return offerBadges(offer, undefined, locale)
    .filter((item) => item.variant !== 'deal')
    .sort((a, b) => BADGE_PRIORITY[a.variant] - BADGE_PRIORITY[b.variant])[0];
}

/**
 * Angebotskarte ohne Kasten: Das Foto im Bogen-Zuschnitt trägt sie, das Herz sitzt in der
 * ausgesparten Ecke, das Preisschild hängt über der unteren Kante. Darunter Titel, Zeit und Ort.
 */
export function OfferCard({ offer, variant = 'large', onOpen, priority, style }: OfferCardProps) {
  const { locale } = useT();
  const topBadge = useTopBadge(offer);
  const compact = variant === 'compact';

  return (
    <OfferPressable
      offer={offer}
      onOpen={onOpen}
      style={[compact && { width: COMPACT_CARD_WIDTH }, style]}
    >
      <View>
        <OfferPhoto
          offer={offer}
          priority={priority}
          figureWidth={compact ? 176 : 220}
          style={compact ? styles.photoCompact : styles.photo}
        />
        {topBadge ? (
          <View style={styles.badge}>
            <Badge label={topBadge.label} variant={topBadge.variant} />
          </View>
        ) : null}
        <OfferHeart locationId={offer.location_id} name={offer.location_name} />
        <PriceTag offer={offer} style={styles.tag} />
      </View>

      <View style={styles.body}>
        <Text variant={compact ? 'headline' : 'title3'} numberOfLines={compact ? 1 : 2}>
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

/** Platzhalter in der Form einer Karte, während die Angebote laden. */
export function OfferCardSkeleton({ variant = 'large' }: { variant?: 'large' | 'compact' }) {
  const compact = variant === 'compact';
  return (
    <View style={compact && { width: COMPACT_CARD_WIDTH }}>
      <Skeleton
        height={undefined}
        style={[compact ? styles.photoCompact : styles.photo, arcCorners('lg')]}
      />
      <View style={styles.body}>
        <Skeleton width="80%" height={20} />
        <Skeleton width="55%" height={14} />
      </View>
    </View>
  );
}

/** So weit hängt das Preisschild über die untere Fotokante. */
const TAG_OVERHANG = space[3];

const styles = StyleSheet.create({
  photo: { width: '100%', aspectRatio: 4 / 3 },
  photoCompact: { width: '100%', aspectRatio: 8 / 7 },
  badge: { position: 'absolute', top: badge.inset, left: badge.inset },
  tag: { position: 'absolute', left: space[4], bottom: -TAG_OVERHANG },
  body: { paddingTop: TAG_OVERHANG + space[3], gap: space[0.5] },
});
