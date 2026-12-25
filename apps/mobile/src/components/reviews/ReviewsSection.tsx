import { Flag } from 'lucide-react-native';
import { useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import {
  Button,
  IconButton,
  LoadError,
  SectionHeader,
  type SheetRef,
  Skeleton,
  Text,
} from '@/components/ui';
import { avatarBlock } from '@/features/profile/profile-logic';
import type { LocationReview } from '@/features/reviews/api';
import { useLocationRating, useLocationReviews, useMyReviews } from '@/features/reviews/queries';
import { formatRating, reviewCountLabel, reviewDateLabel } from '@/features/reviews/review-logic';
import { useT } from '@/lib/i18n/context';
import { blocks, colors, displayFont, radii, space } from '@/theme';

import { ReportReviewSheet } from './ReportReviewSheet';
import { Stars } from './Stars';

/** So viele Bewertungen stehen sofort da, der Rest hinter „Alle Bewertungen“. */
const PREVIEW_COUNT = 3;

function initial(name: string): string {
  return name.trim().charAt(0).toUpperCase() || '?';
}

interface ReviewItemProps {
  review: LocationReview;
  /** Fehlt bei der eigenen Bewertung, die lässt sich nicht melden. */
  onReport?: () => void;
}

function ReviewItem({ review, onReport }: ReviewItemProps) {
  const { t, locale } = useT();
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
          <Text variant="footnote" color="tertiary" style={styles.date}>
            {reviewDateLabel(review.created_at, undefined, locale)}
          </Text>
          {onReport ? (
            <IconButton
              icon={Flag}
              iconSize={16}
              variant="quiet"
              accessibilityLabel={t.parts.report.action(review.author_name)}
              onPress={onReport}
              style={styles.report}
            />
          ) : null}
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
  const mine = useMyReviews();
  const [showAll, setShowAll] = useState(false);
  const reportSheet = useRef<SheetRef>(null);
  const [toReport, setToReport] = useState<LocationReview | null>(null);
  const { t, locale } = useT();

  const items = reviews.data ?? [];
  const visible = showAll ? items : items.slice(0, PREVIEW_COUNT);
  const hasMore = showAll && reviews.hasNextPage && items.length < (rating.data?.review_count ?? 0);

  const report = (review: LocationReview) => {
    setToReport(review);
    reportSheet.current?.present();
  };

  return (
    <View style={styles.section}>
      <SectionHeader title={t.parts.review.sectionTitle} />

      {rating.isPending || reviews.isPending ? (
        <View style={styles.loading}>
          <Skeleton width="45%" height={44} />
          <Skeleton height={88} />
        </View>
      ) : rating.isLoadingError || reviews.isLoadingError ? (
        <LoadError
          compact
          error={rating.error ?? reviews.error}
          onRetry={() => {
            if (rating.isError) void rating.refetch();
            if (reviews.isError) void reviews.refetch();
          }}
        />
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
              <ReviewItem
                key={review.id}
                review={review}
                onReport={
                  mine.data?.some((own) => own.id === review.id) ? undefined : () => report(review)
                }
              />
            ))}
          </View>

          {hasMore ? (
            <Button
              label={t.parts.review.showMore}
              variant="secondary"
              fullWidth
              loading={reviews.isFetchingNextPage}
              onPress={() => void reviews.fetchNextPage()}
            />
          ) : null}
          {items.length > PREVIEW_COUNT ? (
            <Button
              label={showAll ? t.parts.review.showLess : t.parts.review.showAll}
              variant={hasMore ? 'ghost' : 'secondary'}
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

      <ReportReviewSheet sheetRef={reportSheet} review={toReport} locationName={locationName} />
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
  date: { flexShrink: 0 },
  // Die Touch-Fläche ist höher als die Zeile und soll sie nicht auseinanderschieben.
  report: { marginLeft: 'auto', marginRight: -space[3], marginVertical: -space[3] },
  comment: { paddingTop: space[1] },
});
