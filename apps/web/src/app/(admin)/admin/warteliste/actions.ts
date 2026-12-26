'use server';

import { revalidatePath } from 'next/cache';
import { parseRpcError } from '@repo/shared';
import type { AdminActionState } from '@/lib/admin/action';
import { requireAdmin } from '@/lib/auth';
import { getT } from '@/lib/i18n/locale';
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
