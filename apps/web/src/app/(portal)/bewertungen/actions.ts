'use server';

import { revalidatePath } from 'next/cache';
import { parseRpcError, reportReviewSchema } from '@repo/shared';
import { translateValidationMessage } from '@repo/shared/i18n';
import { requireAccount } from '@/lib/auth';
import { getT } from '@/lib/i18n/locale';
import { createClient } from '@/lib/supabase/server';

export interface ReportState {
  done?: true;
  errors: { reason?: string; comment?: string };
  formError?: string;
}

/** Meldet eine Bewertung dem Hereinspaziert-Team (`report_review`). Zweimal melden ist kein Fehler. */
export async function reportReviewAction(
  _prev: ReportState,
  formData: FormData,
): Promise<ReportState> {
  await requireAccount();
  const { locale, t } = await getT();
  const parsed = reportReviewSchema.safeParse({
    review_id: formData.get('review_id'),
    reason: formData.get('reason'),
    comment: formData.get('comment') ?? '',
  });
  if (!parsed.success) {
    const errors: ReportState['errors'] = {};
    for (const { path, message } of parsed.error.issues) {
      if (path[0] === 'reason' || path[0] === 'comment') {
        errors[path[0]] ??= translateValidationMessage(message, locale);
      }
    }
    const known = errors.reason || errors.comment;
    return { errors, ...(known ? {} : { formError: t.reviews.report.failed }) };
  }

  const { review_id, reason, comment } = parsed.data;
  const supabase = await createClient();
  const { error } = await supabase.rpc('report_review', {
    p_review_id: review_id,
    p_reason: reason,
    ...(comment ? { p_comment: comment } : {}),
  });
  if (error) {
    return {
      errors: {},
      formError: parseRpcError(error, locale)?.message ?? t.reviews.report.failed,
    };
  }

  revalidatePath('/bewertungen');
  return { errors: {}, done: true };
}
