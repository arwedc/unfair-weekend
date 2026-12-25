'use server';

import { revalidatePath } from 'next/cache';
import { parseRpcError } from '@repo/shared';
import { requireAdmin } from '@/lib/auth';
import { getT } from '@/lib/i18n/locale';
import { createClient } from '@/lib/supabase/server';
import { isUuid } from '@/lib/uuid';

/** Fehler kommen als Text zurück: Geworfene Meldungen blendet Next im Live-Betrieb aus. */
export interface ReviewLocationState {
  error?: string;
}

export async function approveLocationAction(
  _prev: ReviewLocationState,
  formData: FormData,
): Promise<ReviewLocationState> {
  await requireAdmin();
  const { locale, t } = await getT();
  const locationId = String(formData.get('location_id') ?? '');
  const mergeId = String(formData.get('merge_company_id') ?? '');
  if (formData.get('verified') !== 'on') return { error: t.onboarding.admin.verifyFirst };
  if (!isUuid(locationId) || (mergeId && !isUuid(mergeId))) return { error: t.common.invalidInput };

  const supabase = await createClient();
  const { error } = await supabase.rpc('approve_location', {
    p_location_id: locationId,
    ...(mergeId ? { p_merge_into_company_id: mergeId } : {}),
  });
  if (error) {
    return { error: parseRpcError(error, locale)?.message ?? t.onboarding.admin.approveFailed };
  }
  revalidatePath('/admin/standorte');
  return {};
}

export async function rejectLocationAction(
  _prev: ReviewLocationState,
  formData: FormData,
): Promise<ReviewLocationState> {
  await requireAdmin();
  const { locale, t } = await getT();
  const locationId = String(formData.get('location_id') ?? '');
  const reason = String(formData.get('reason') ?? '').trim();
  if (!isUuid(locationId)) return { error: t.common.invalidInput };
  if (reason.length < 3 || reason.length > 500) {
    return { error: t.onboarding.admin.rejectReasonLength };
  }

  const supabase = await createClient();
  const { error } = await supabase.rpc('reject_location', {
    p_location_id: locationId,
    p_reason: reason,
  });
  if (error) {
    return { error: parseRpcError(error, locale)?.message ?? t.onboarding.admin.rejectFailed };
  }
  revalidatePath('/admin/standorte');
  return {};
}
