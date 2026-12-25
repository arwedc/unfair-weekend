'use server';

import { revalidatePath } from 'next/cache';
import { parseRpcError, toRpcArgs } from '@repo/shared';
import {
  parseSettings,
  readSettingsValues,
  settingsToValues,
  type SettingsState,
} from '@/lib/admin/settings';
import { requireAdmin } from '@/lib/auth';
import { getT } from '@/lib/i18n/locale';
import { createClient } from '@/lib/supabase/server';

export async function saveSettingsAction(
  _prev: SettingsState,
  formData: FormData,
): Promise<SettingsState> {
  await requireAdmin();
  const [supabase, { locale, t }] = await Promise.all([createClient(), getT()]);
  const values = readSettingsValues(formData);
  const { input, errors } = parseSettings(values, locale);
  if (!input) return { errors, values, formError: t.common.checkFields };

  const { data, error } = await supabase.rpc('update_settings', toRpcArgs(input));
  if (error || !data) {
    const message = parseRpcError(error, locale)?.message ?? t.common.saveFailed;
    return { errors: {}, values, formError: message };
  }
  revalidatePath('/admin', 'layout');
  return { errors: {}, values: settingsToValues(data), saved: true };
}
