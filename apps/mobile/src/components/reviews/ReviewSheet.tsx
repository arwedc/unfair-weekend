import { useState, type RefObject } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button, Input, Sheet, Text, type SheetRef } from '@/components/ui';
import { useCreateReview } from '@/features/reviews/queries';
import { ratingWord, REVIEW_COMMENT_MAX } from '@/features/reviews/review-logic';
import { errorMessage } from '@/lib/api-error';
import { haptics } from '@/lib/haptics';
import { useT } from '@/lib/i18n/context';
import { colors, space } from '@/theme';

import { StarInput } from './Stars';

export interface ReviewSheetProps {
  sheetRef: RefObject<SheetRef | null>;
  voucherId: string;
  locationName: string;
}

/** Bewertung schreiben: Sterne (Pflicht) und ein kurzer Text (optional). */
export function ReviewSheet({ sheetRef, voucherId, locationName }: ReviewSheetProps) {
  const create = useCreateReview();
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const { t, locale } = useT();
  const m = t.parts.review;
  const word = ratingWord(rating, locale);
  // Die Zeichen zählt das Sheet erst, wenn es eng wird.
  const showCount = comment.length >= REVIEW_COMMENT_MAX * 0.8;

  const send = () => {
    create.mutate(
      { voucherId, rating, comment },
      {
        onSuccess: () => {
          haptics.success();
          sheetRef.current?.dismiss();
        },
        onError: () => {
          haptics.error();
        },
      },
    );
  };

  return (
    <Sheet ref={sheetRef} title={m.howWas(locationName)} onDismiss={() => create.reset()}>
      <View style={styles.stars}>
        <StarInput value={rating} onChange={setRating} />
        <Text variant="title3" color={word ? 'primary' : 'tertiary'} align="center">
          {word ?? m.tapStars}
        </Text>
      </View>

      <Input
        label={m.tellMore}
        placeholder={m.placeholder}
        value={comment}
        onChangeText={setComment}
        rows={3}
        maxLength={REVIEW_COMMENT_MAX}
        hint={showCount ? `${comment.length}/${REVIEW_COMMENT_MAX}` : undefined}
      />

      <Text variant="footnote" color="tertiary">
        {m.privacy}
      </Text>

      {create.error ? (
        <Text
          variant="callout"
          accessibilityLiveRegion="polite"
          style={{ color: colors.status.error.text }}
        >
          {errorMessage(create.error)}
        </Text>
      ) : null}

      <Button
        label={m.send}
        size="lg"
        fullWidth
        haptic
        disabled={rating === 0}
        // Nach dem Senden gesperrt lassen, bis das Sheet zu ist.
        loading={create.isPending || create.isSuccess}
        onPress={send}
      />
    </Sheet>
  );
}

const styles = StyleSheet.create({
  stars: { gap: space[2], paddingVertical: space[2] },
});
