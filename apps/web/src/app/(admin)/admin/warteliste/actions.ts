'use server';

import { revalidatePath } from 'next/cache';
import { parseRpcError } from '@repo/shared';
import type { AdminActionState } from '@/lib/admin/action';
import { readMailLimit } from '@/lib/admin/launch-mail';
import { requireAdmin } from '@/lib/auth';
import { getT } from '@/lib/i18n/locale';
import { appStores } from '@/lib/launch/links';
import { berlinLocalToUtc } from '@/lib/offers/berlin-time';
import { createClient } from '@/lib/supabase/server';

/** Startdatum setzen, leer nimmt es zurück. */
export async function setLaunchAction(
  _prev: AdminActionState,
  formData: FormData,
): Promise<AdminActionState> {
  await requireAdmin();
  const [supabase, { locale, t }] = await Promise.all([createClient(), getT()]);
  const m = t.adminArea.waitlist.launch;
  const value = String(formData.get('launch_at') ?? '').trim();
  const launchAt = value ? berlinLocalToUtc(value) : null;
  if (value && !launchAt) return { error: m.invalid };
  const { error } = await supabase.rpc(
    'set_launch_at',
    launchAt ? { p_launch_at: launchAt.toISOString() } : {},
  );
  if (error) return { error: parseRpcError(error, locale)?.message ?? t.common.saveFailed };
  revalidatePath('/admin', 'layout');
  return { done: m.saved };
}

/** Mail zum Start an alle mit bestätigter Adresse, auf Wunsch nur an die nächsten paar. */
export async function sendLaunchMailsAction(
  _prev: AdminActionState,
  formData: FormData,
): Promise<AdminActionState> {
  await requireAdmin();
  const [supabase, { locale, t }] = await Promise.all([createClient(), getT()]);
  const m = t.adminArea.waitlist.mail;
  const limit = readMailLimit(String(formData.get('limit') ?? ''));
  if (limit === undefined) return { error: m.limitInvalid };
  if (!appStores()) return { error: m.noStores };
  const { data, error } = await supabase.rpc(
    'send_launch_mails',
    limit === null ? {} : { p_limit: limit },
  );
  if (error) {
    return { error: parseRpcError(error, locale)?.message ?? t.adminArea.actions.failed };
  }
  revalidatePath('/admin', 'layout');
  return { done: m.queuedNow(data) };
}

/** Beide Mails der Warteliste als Probe an die eigene Adresse. */
export async function sendWaitlistTestMailsAction(): Promise<AdminActionState> {
  await requireAdmin();
  const [supabase, { locale, t }] = await Promise.all([createClient(), getT()]);
  const { error } = await supabase.rpc('send_waitlist_test_mails');
  if (error) {
    return { error: parseRpcError(error, locale)?.message ?? t.adminArea.actions.failed };
  }
  revalidatePath('/admin', 'layout');
  return { done: t.adminArea.waitlist.mail.testDone };
}

export async function removeWaitlistEntryAction(
  _prev: AdminActionState,
  formData: FormData,
): Promise<AdminActionState> {
  await requireAdmin();
  const [supabase, { locale, t }] = await Promise.all([createClient(), getT()]);
  const id = String(formData.get('id') ?? '');
  if (!/^\d{1,9}$/.test(id)) return { error: t.common.invalidInput };
  const { error } = await supabase.rpc('remove_waitlist_entry', { p_number: Number(id) });
  if (error) {
    return { error: parseRpcError(error, locale)?.message ?? t.adminArea.actions.failed };
  }
  revalidatePath('/admin', 'layout');
  return { done: t.adminArea.waitlist.removed(Number(id)) };
}
