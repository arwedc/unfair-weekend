'use server';

import { revalidatePath } from 'next/cache';
import { parseRpcError } from '@repo/shared';
import { formatDate } from '@repo/shared/utils';
import { readBlockDays, reasonProblem, type AdminActionState } from '@/lib/admin/action';
import { requireAdmin } from '@/lib/auth';
import { getT } from '@/lib/i18n/locale';
import { createClient } from '@/lib/supabase/server';
import { isUuid } from '@/lib/uuid';

/**
 * Aktionen aus den Listen im Admin-Bereich. Die Rechte prüft jede RPC selbst noch einmal.
 * Fehler kommen als Text zurück: Geworfene Meldungen blendet Next im Live-Betrieb aus.
 */

/** Was jede Aktion braucht: geprüfte Rolle, Verbindung und Texte. */
async function connect() {
  await requireAdmin();
  const [supabase, { locale, t }] = await Promise.all([createClient(), getT()]);
  const m = t.adminArea;
  return {
    supabase,
    locale,
    t,
    m,
    failed: (error: { message: string }): AdminActionState => ({
      error: parseRpcError(error, locale)?.message ?? m.actions.failed,
    }),
  };
}

/** Dazu die Angaben aus dem Formular einer Zeile. */
async function open(formData: FormData, { reasonRequired = false } = {}) {
  const context = await connect();
  const { t, m } = context;
  const id = String(formData.get('id') ?? '');
  const name = String(formData.get('name') ?? '');
  const reason = String(formData.get('reason') ?? '').trim();

  const problem = reasonProblem(reason, reasonRequired);
  const invalid = !isUuid(id)
    ? t.common.invalidInput
    : problem
      ? m.actions[problem === 'length' ? 'reasonLength' : 'reasonTooLong']
      : null;

  return { ...context, id, name, reason, invalid };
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

/** Gast sperren. Ersetzt eine frühere Sperre durch einen Admin. */
export async function blockUserAction(
  _prev: AdminActionState,
  formData: FormData,
): Promise<AdminActionState> {
  const { supabase, locale, t, m, id, name, reason, invalid, failed } = await open(formData, {
    reasonRequired: true,
  });
  if (invalid) return { error: invalid };
  const days = readBlockDays(formData.get('days'));
  if (!days) return { error: t.common.invalidInput };
  const { data, error } = await supabase.rpc('block_user', {
    p_user_id: id,
    p_reason: reason,
    p_days: days,
  });
  if (error) return failed(error);
  // Das Ende kommt vom Server: Eine längere Sperre wegen No-Shows bleibt bestehen.
  const until = formatDate(data, { withWeekday: false, withYear: true, locale });
  return finish(m.users.blocked(name, until));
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

/** Probe-Mail an die eigene Adresse. Geht auch bei ausgeschaltetem Versand. */
export async function sendTestEmailAction(): Promise<AdminActionState> {
  const { supabase, m, failed } = await connect();
  const { error } = await supabase.rpc('send_test_email');
  return error ? failed(error) : finish(m.operations.testEmailQueued);
}

async function switchEmails(enabled: boolean): Promise<AdminActionState> {
  const { supabase, m, failed } = await connect();
  const { error } = await supabase.rpc('set_emails_enabled', { p_enabled: enabled });
  return error
    ? failed(error)
    : finish(enabled ? m.operations.emailsTurnedOn : m.operations.emailsTurnedOff);
}

export async function turnOnEmailsAction(): Promise<AdminActionState> {
  return switchEmails(true);
}

export async function turnOffEmailsAction(): Promise<AdminActionState> {
  return switchEmails(false);
}
