import { REVIEW_REPORT_REASONS } from '@repo/shared';
import { getLabels } from '@repo/shared/i18n';
import { useRouter } from 'expo-router';
import { useState, type RefObject } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button, Chip, Input, Sheet, Text, type SheetRef } from '@/components/ui';
import { useAuth } from '@/features/auth/auth-context';
import type { LocationReview } from '@/features/reviews/api';
import { useReportReview } from '@/features/reviews/queries';
import { REPORT_COMMENT_MAX } from '@/features/reviews/review-logic';
import { errorMessage } from '@/lib/api-error';
import { haptics } from '@/lib/haptics';
import { useT } from '@/lib/i18n/context';
import { SUPPORT_EMAIL, writeToSupport } from '@/lib/support';
import { colors, space } from '@/theme';

type Reason = (typeof REVIEW_REPORT_REASONS)[number];

export interface ReportReviewSheetProps {
  sheetRef: RefObject<SheetRef | null>;
  /** Die Bewertung, um die es geht. */
  review: LocationReview | null;
  locationName: string;
}

/**
 * Bewertung melden: Grund wählen, optional ein Satz dazu. Danach prüft das Team sie, und wer
 * gemeldet hat, sieht sie nicht mehr. Ohne Konto geht es per E-Mail.
 */
export function ReportReviewSheet({ sheetRef, review, locationName }: ReportReviewSheetProps) {
  const router = useRouter();
  const { t, locale } = useT();
  const m = t.parts.report;
  const reasons = getLabels(locale).reviewReportReason;
  const { userId } = useAuth();
  const report = useReportReview();
  const [reason, setReason] = useState<Reason | null>(null);
  const [comment, setComment] = useState('');
  const [mailFailed, setMailFailed] = useState(false);
  const showCount = comment.length >= REPORT_COMMENT_MAX * 0.8;

  const close = () => sheetRef.current?.dismiss();
  const reset = () => {
    report.reset();
    setReason(null);
    setComment('');
    setMailFailed(false);
  };

  const send = () => {
    if (!review || !reason) return;
    report.mutate(
      { reviewId: review.id, reason, comment },
      { onSuccess: haptics.success, onError: haptics.error },
    );
  };

  const sendMail = async () => {
    if (!review) return;
    const sent = await writeToSupport({
      subject: m.mailSubject(locationName),
      text: m.mailText(review.author_name, locationName, review.id),
    });
    if (sent) close();
    else setMailFailed(true);
  };

  if (report.isSuccess) {
    return (
      <Sheet ref={sheetRef} title={m.doneTitle} onDismiss={reset}>
        <Text variant="body" color="secondary" accessibilityLiveRegion="polite">
          {m.doneText}
        </Text>
        <Button label={m.close} size="lg" fullWidth onPress={close} />
      </Sheet>
    );
  }

  if (userId === null) {
    return (
      <Sheet ref={sheetRef} title={m.title} onDismiss={reset}>
        <Text variant="body" color="secondary">
          {SUPPORT_EMAIL ? m.signInOrMail : m.signIn}
        </Text>
        {mailFailed ? (
          <Text variant="callout" selectable accessibilityLiveRegion="polite">
            {t.profile.contact.noMailApp(SUPPORT_EMAIL ?? '')}
          </Text>
        ) : null}
        <Button
          label={t.common.signIn}
          size="lg"
          fullWidth
          onPress={() => {
            close();
            router.push('/anmelden');
          }}
        />
        {SUPPORT_EMAIL ? (
          <Button label={m.byMail} variant="secondary" fullWidth onPress={() => void sendMail()} />
        ) : null}
      </Sheet>
    );
  }

  return (
    <Sheet ref={sheetRef} title={m.title} onDismiss={reset}>
      <Text variant="body" color="secondary">
        {m.intro}
      </Text>

      <View style={styles.reasons} accessibilityLabel={m.reason}>
        {REVIEW_REPORT_REASONS.map((option) => (
          <Chip
            key={option}
            label={reasons[option]}
            selected={reason === option}
            onPress={() => setReason(option)}
          />
        ))}
      </View>

      <Input
        label={m.comment}
        placeholder={m.commentPlaceholder}
        value={comment}
        onChangeText={setComment}
        rows={3}
        maxLength={REPORT_COMMENT_MAX}
        hint={showCount ? `${comment.length}/${REPORT_COMMENT_MAX}` : undefined}
      />

      {report.error ? (
        <Text
          variant="callout"
          accessibilityLiveRegion="polite"
          style={{ color: colors.status.error.text }}
        >
          {errorMessage(report.error)}
        </Text>
      ) : null}

      <Button
        label={m.send}
        size="lg"
        fullWidth
        haptic
        disabled={reason === null}
        loading={report.isPending}
        onPress={send}
      />
    </Sheet>
  );
}

const styles = StyleSheet.create({
  reasons: { alignSelf: 'stretch', flexDirection: 'row', flexWrap: 'wrap', gap: space[2] },
});
