'use server';

import { revalidatePath } from 'next/cache';
import { parseRpcError } from '@repo/shared';
import { reasonProblem, type AdminActionState } from '@/lib/admin/action';
import { requireAdmin } from '@/lib/auth';
import { getT } from '@/lib/i18n/locale';
import { createClient } from '@/lib/supabase/server';
import { isUuid } from '@/lib/uuid';

/**
 * Aktionen aus den Listen im Admin-Bereich. Die Rechte prüft jede RPC selbst noch einmal.
 * Fehler kommen als Text zurück: Geworfene Meldungen blendet Next im Live-Betrieb aus.
 */

/** Was jede Aktion braucht: geprüfte Rolle, Verbindung, Texte und die Angaben aus dem Formular. */
async function open(formData: FormData, { reasonRequired = false } = {}) {
  await requireAdmin();
  const [supabase, { locale, t }] = await Promise.all([createClient(), getT()]);
  const m = t.adminArea;
  const id = String(formData.get('id') ?? '');
  const name = String(formData.get('name') ?? '');
  const reason = String(formData.get('reason') ?? '').trim();

  const problem = reasonProblem(reason, reasonRequired);
  const invalid = !isUuid(id)
    ? t.common.invalidInput
    : problem
      ? m.actions[problem === 'length' ? 'reasonLength' : 'reasonTooLong']
      : null;

  return {
    supabase,
    m,
    id,
    name,
    reason,
    invalid,
    failed: (error: { message: string }): AdminActionState => ({
      error: parseRpcError(error, locale)?.message ?? m.actions.failed,
    }),
  };
}

function finish(done: string): AdminActionState {
  revalidatePath('/admin', 'layout');
  return { done };
}

/** Freigeschalteten Partner sperren. Sagt seine aktuellen Angebote ab. */
export async function blockPartnerAction(
  _prev: AdminActionState,
  formData: FormData,
): Promise<AdminActionState> {
  const { supabase, m, id, name, reason, invalid, failed } = await open(formData, {
    reasonRequired: true,
  });
  if (invalid) return { error: invalid };
  const { data, error } = await supabase.rpc('reject_location', {
    p_location_id: id,
    p_reason: reason,
  });
  if (error) return failed(error);
  const result = data as { cancelled_offers: number; cancelled_vouchers: number };
  return finish(m.partners.blocked(name, result.cancelled_offers, result.cancelled_vouchers));
}

export async function approvePartnerAction(
  _prev: AdminActionState,
  formData: FormData,
): Promise<AdminActionState> {
  const { supabase, m, id, name, invalid, failed } = await open(formData);
  if (invalid) return { error: invalid };
  const { error } = await supabase.rpc('approve_location', { p_location_id: id });
  return error ? failed(error) : finish(m.partners.approved(name));
}

/** Angebot entfernen. Wirkt für Gäste wie eine Absage. */
export async function removeOfferAction(
  _prev: AdminActionState,
  formData: FormData,
): Promise<AdminActionState> {
  const { supabase, m, id, name, reason, invalid, failed } = await open(formData, {
    reasonRequired: true,
  });
  if (invalid) return { error: invalid };
  const { data, error } = await supabase.rpc('remove_offer', { p_offer_id: id, p_reason: reason });
  if (error) return failed(error);
  return finish(
    m.offers.removed(name, (data as { cancelled_vouchers: number }).cancelled_vouchers),
  );
}

/** Bewertung ausblenden. Erledigt auch offene Meldungen dazu. */
export async function hideReviewAction(
  _prev: AdminActionState,
  formData: FormData,
): Promise<AdminActionState> {
  const { supabase, m, id, reason, invalid, failed } = await open(formData);
  if (invalid) return { error: invalid };
  const { error } = await supabase.rpc('set_review_hidden', {
    p_review_id: id,
    p_hidden: true,
    ...(reason ? { p_reason: reason } : {}),
  });
  return error ? failed(error) : finish(m.reviews.hidden);
}

export async function showReviewAction(
  _prev: AdminActionState,
  formData: FormData,
): Promise<AdminActionState> {
  const { supabase, m, id, invalid, failed } = await open(formData);
  if (invalid) return { error: invalid };
  const { error } = await supabase.rpc('set_review_hidden', { p_review_id: id, p_hidden: false });
  return error ? failed(error) : finish(m.reviews.shown);
}

export async function dismissReportsAction(
  _prev: AdminActionState,
  formData: FormData,
): Promise<AdminActionState> {
  const { supabase, m, id, invalid, failed } = await open(formData);
  if (invalid) return { error: invalid };
  const { error } = await supabase.rpc('dismiss_review_reports', { p_review_id: id });
  return error ? failed(error) : finish(m.reviews.dismissed);
}

export async function unblockUserAction(
  _prev: AdminActionState,
  formData: FormData,
): Promise<AdminActionState> {
  const { supabase, m, id, invalid, failed } = await open(formData);
  if (invalid) return { error: invalid };
  const { error } = await supabase.rpc('unblock_user', { p_user_id: id });
  return error ? failed(error) : finish(m.users.unblocked);
}
