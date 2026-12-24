import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button, SectionHeader, Skeleton, Text } from '@/components/ui';
import { avatarBlock } from '@/features/profile/profile-logic';
import type { LocationReview } from '@/features/reviews/api';
import { useLocationRating, useLocationReviews } from '@/features/reviews/queries';
import { formatRating, reviewCountLabel, reviewDateLabel } from '@/features/reviews/review-logic';
import { useT } from '@/lib/i18n/context';
import { blocks, colors, displayFont, radii, space } from '@/theme';

import { Stars } from './Stars';

/** So viele Bewertungen stehen sofort da, der Rest hinter „Alle Bewertungen“. */
const PREVIEW_COUNT = 3;

function initial(name: string): string {
  return name.trim().charAt(0).toUpperCase() || '?';
}

function ReviewItem({ review }: { review: LocationReview }) {
  const { locale } = useT();
  const block = blocks[avatarBlock(review.author_name)];
  return (
    <View style={styles.item}>
      <View style={[styles.avatar, { backgroundColor: block.bg }]}>
        <Text variant="headline" maxFontSizeMultiplier={1.2} style={{ color: block.on }}>
          {initial(review.author_name)}
        </Text>
      </View>
      <View style={styles.itemBody}>
        <View style={styles.meta}>
          <Text variant="bodyStrong" numberOfLines={1} style={styles.author}>
            {review.author_name}
          </Text>
          <Text variant="footnote" color="tertiary">
            {reviewDateLabel(review.created_at, undefined, locale)}
          </Text>
        </View>
        <Stars value={review.rating} size={14} />
        {review.comment ? (
          <Text variant="body" color="secondary" style={styles.comment}>
            {review.comment}
          </Text>
        ) : null}
      </View>
    </View>
  );
}

export interface ReviewsSectionProps {
  locationId: string;
  /** Für den Leerzustand, z. B. „Kochwerk Altstadt“. */
  locationName: string;
}

/**
 * „Das sagen andere“: großer Durchschnitt mit Sternen, die neuesten Bewertungen und
 * „Alle Bewertungen“. Ohne Bewertungen ein freundlicher Hinweis, wie man bewertet.
 */
export function ReviewsSection({ locationId, locationName }: ReviewsSectionProps) {
  const rating = useLocationRating(locationId);
  const reviews = useLocationReviews(locationId);
  const [showAll, setShowAll] = useState(false);
  const { t, locale } = useT();

  const items = reviews.data ?? [];
  const visible = showAll ? items : items.slice(0, PREVIEW_COUNT);

  return (
    <View style={styles.section}>
      <SectionHeader title={t.parts.review.sectionTitle} />

      {rating.isPending || reviews.isPending ? (
        <View style={styles.loading}>
          <Skeleton width="45%" height={44} />
          <Skeleton height={88} />
        </View>
      ) : rating.data ? (
        <>
          <View style={styles.summary}>
            <Text style={styles.average}>{formatRating(rating.data.average_rating, locale)}</Text>
            <View style={styles.summaryText}>
              <Stars value={rating.data.average_rating} size={22} />
              <Text variant="footnote" color="secondary">
                {reviewCountLabel(rating.data.review_count, locale)}
              </Text>
            </View>
          </View>

          <View style={styles.items}>
            {visible.map((review) => (
              <ReviewItem key={review.id} review={review} />
            ))}
          </View>

          {items.length > PREVIEW_COUNT ? (
            <Button
              label={showAll ? t.parts.review.showLess : t.parts.review.showAll}
              variant="secondary"
              fullWidth
              onPress={() => setShowAll((value) => !value)}
            />
          ) : null}
        </>
      ) : (
        <Text variant="body" color="secondary">
          {t.parts.review.none(locationName)}
        </Text>
      )}
    </View>
  );
}

const AVATAR_SIZE = space[10];

const styles = StyleSheet.create({
  section: { gap: space[4] },
  loading: { gap: space[3] },
  summary: { flexDirection: 'row', alignItems: 'center', gap: space[4] },
  average: {
    fontFamily: displayFont(800),
    fontSize: 64,
    lineHeight: 68,
    letterSpacing: -2.5,
    color: colors.text.primary,
    fontVariant: ['tabular-nums'],
  },
  summaryText: { gap: space[1] },
  items: { gap: space[6], paddingTop: space[2] },
  item: { flexDirection: 'row', gap: space[3] },
  itemBody: { flex: 1, gap: space[1] },
  avatar: {
    width: AVATAR_SIZE,
    height: AVATAR_SIZE,
    borderRadius: radii.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  meta: { flexDirection: 'row', alignItems: 'baseline', gap: space[2] },
  author: { flexShrink: 1 },
  comment: { paddingTop: space[1] },
});
