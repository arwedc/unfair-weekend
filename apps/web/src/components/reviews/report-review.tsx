'use client';

import { CircleCheck, Clock, Flag } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { REVIEW_REPORT_REASONS } from '@repo/shared';
import { reportReviewAction } from '@/app/(portal)/bewertungen/actions';
import { fieldAria, focusFirstInvalid } from '@/components/offers/form-parts';
import { Button, Field, inputClass, Notice, Select, Spinner } from '@/components/ui';
import { useT } from '@/lib/i18n/context';
import type { ReportStatus } from '@/lib/reviews/queries';
import { submitWithoutReset } from '@/lib/submit-form';
import { useConfirm } from '@/lib/use-confirm';
import { useFieldErrors } from '@/lib/use-field-errors';
import { useFormAction } from '@/lib/use-form-action';

/**
 * Eine Bewertung dem Hereinspaziert-Team melden. Danach steht hier statt des Knopfs, dass die Meldung
 * angekommen ist und später, dass sie geprüft wurde.
 */
export function ReportReview({
  reviewId,
  authorName,
  reported,
}: {
  reviewId: string;
  authorName: string;
  /** Eigene Meldung zu dieser Bewertung, falls es eine gibt. */
  reported: ReportStatus | null;
}) {
  const { t, labels } = useT();
  const m = t.reviews.report;
  const { open, focusRef, ask, dismiss } = useConfirm();
  const [state, action, pending] = useFormAction(
    reportReviewAction,
    { errors: {} },
    (_, formError) => ({ errors: {}, formError }),
  );
  const { errors, onChange } = useFieldErrors(state);
  const fieldsRef = useRef<HTMLDivElement>(null);
  useEffect(() => focusFirstInvalid(fieldsRef.current), [state]);
  const status = reported ?? (state.done ? 'offen' : null);
  const field = (name: string) => `${name}-${reviewId}`;

  if (status) {
    const Icon = status === 'offen' ? Clock : CircleCheck;
    return (
      <p
        ref={focusRef}
        tabIndex={-1}
        className="flex min-h-9 items-center gap-1.5 text-footnote text-text-secondary focus:outline-none"
      >
        <Icon aria-hidden className="size-4 shrink-0" />
        {status === 'offen' ? m.pending : m.kept}
      </p>
    );
  }

  if (!open) {
    return (
      <Button
        ref={focusRef}
        type="button"
        variant="ghost"
        size="sm"
        aria-label={m.openAria(authorName)}
        onClick={ask}
        className="-ml-3"
      >
        <Flag aria-hidden />
        {m.open}
      </Button>
    );
  }

  return (
    <form
      ref={focusRef}
      tabIndex={-1}
      aria-label={m.openAria(authorName)}
      action={action}
      onSubmit={(event) => submitWithoutReset(event, action)}
      onChange={onChange}
      className="mt-2 w-full space-y-4 rounded-input bg-background-muted p-4 focus:outline-none motion-safe:animate-rise sm:p-5"
      noValidate
    >
      <input type="hidden" name="review_id" value={reviewId} />
      <div>
        <p className="text-body-strong text-text-primary">{m.title}</p>
        <p className="mt-1 text-callout text-text-secondary">{m.text}</p>
      </div>
      <div ref={fieldsRef} className="space-y-4">
        <Field id={field('reason')} label={m.reason} error={errors.reason}>
          <Select
            id={field('reason')}
            name="reason"
            defaultValue=""
            required
            {...fieldAria(field('reason'), errors.reason)}
          >
            <option value="" disabled>
              {m.choose}
            </option>
            {REVIEW_REPORT_REASONS.map((reason) => (
              <option key={reason} value={reason}>
                {labels.reviewReportReason[reason]}
              </option>
            ))}
          </Select>
        </Field>
        <Field
          id={field('comment')}
          label={m.comment}
          optional={t.common.optional}
          hint={m.commentHint}
          error={errors.comment}
        >
          <textarea
            id={field('comment')}
            name="comment"
            rows={2}
            maxLength={500}
            className={inputClass}
            {...fieldAria(field('comment'), errors.comment, true)}
          />
        </Field>
      </div>
      {state.formError ? <Notice tone="error">{state.formError}</Notice> : null}
      <div className="flex flex-wrap gap-2">
        <Button type="submit" size="sm" disabled={pending}>
          {pending ? <Spinner /> : null}
          {m.submit}
        </Button>
        <Button type="button" size="sm" variant="ghost" disabled={pending} onClick={dismiss}>
          {t.common.cancel}
        </Button>
      </div>
    </form>
  );
}
