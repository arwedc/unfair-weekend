'use server';

import { revalidatePath } from 'next/cache';
import { parseRpcError } from '@repo/shared';
import type { AdminActionState } from '@/lib/admin/action';
import { getAdminAccess, requireAdmin } from '@/lib/auth';
import { getT } from '@/lib/i18n/locale';
import { createClient } from '@/lib/supabase/server';

/** Eigenes Gerät entfernen. Das letzte bleibt, solange der zweite Faktor Pflicht ist. */
export async function removeDeviceAction(
  _prev: AdminActionState,
  formData: FormData,
): Promise<AdminActionState> {
  await requireAdmin();
  const [supabase, admin, { t }] = await Promise.all([createClient(), getAdminAccess(), getT()]);
  const m = t.adminArea.security;
  const id = String(formData.get('id') ?? '');

  const { data, error: listError } = await supabase.auth.mfa.listFactors();
  if (listError) return { error: t.adminArea.actions.failed };
  const device = data.totp.find((factor) => factor.id === id);
  if (!device) return { error: m.deviceGone };
  if (admin?.required && data.totp.length === 1) return { error: m.lastDevice };

  const { error } = await supabase.auth.mfa.unenroll({ factorId: device.id });
  if (error) return { error: t.adminArea.actions.failed };
  // Das Token kennt sonst noch den alten Stand.
  await supabase.auth.refreshSession();
  revalidatePath('/admin/einstellungen', 'layout');
  return { done: m.removed(device.friendly_name ?? t.account.factor.title) };
}

/** Zweiten Faktor für alle Admins zur Pflicht machen oder freistellen. `id` ist `an` oder `aus`. */
export async function setFactorRequiredAction(
  _prev: AdminActionState,
  formData: FormData,
): Promise<AdminActionState> {
  await requireAdmin();
  const [supabase, { locale, t }] = await Promise.all([createClient(), getT()]);
  const m = t.adminArea.security;
  const required = formData.get('id') === 'an';
  const { error } = await supabase.rpc('set_admin_mfa_required', { p_required: required });
  if (error) {
    return { error: parseRpcError(error, locale)?.message ?? t.adminArea.actions.failed };
  }
  revalidatePath('/admin/einstellungen', 'layout');
  return { done: required ? m.requiredOn : m.requiredOff };
}
