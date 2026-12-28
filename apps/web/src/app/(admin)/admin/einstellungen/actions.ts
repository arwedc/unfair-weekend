'use server';

import { revalidatePath } from 'next/cache';
import { appVersionSchema, parseRpcError, toRpcArgs } from '@repo/shared';
import { translateValidationMessage } from '@repo/shared/i18n';
import type { AdminActionState } from '@/lib/admin/action';
import {
  parseSettings,
  readSettingsValues,
  settingsToValues,
  type SettingsState,
} from '@/lib/admin/settings';
import { requireAdmin } from '@/lib/auth';
import { TURNSTILE_SITE_KEY } from '@/lib/captcha';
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

/** Älteste Version der App, die sich noch verbinden darf. Ohne Eingabe wird sie aufgehoben. */
export async function setMinVersionAction(
  _prev: AdminActionState,
  formData: FormData,
): Promise<AdminActionState> {
  await requireAdmin();
  const [supabase, { locale, t }] = await Promise.all([createClient(), getT()]);
  const m = t.adminArea.settings;
  const clear = formData.get('id') === 'aufheben';
  const parsed = appVersionSchema.safeParse(formData.get('version') ?? '');
  if (!clear && !parsed.success) {
    return {
      error: translateValidationMessage(parsed.error.issues[0]?.message ?? '', locale),
    };
  }
  const version = clear ? null : (parsed.data ?? null);
  const { error } = await supabase.rpc(
    'set_min_app_version',
    version ? { p_version: version } : {},
  );
  if (error) return { error: parseRpcError(error, locale)?.message ?? t.common.saveFailed };
  revalidatePath('/admin/einstellungen');
  return { done: version ? m.appSaved(version) : m.appCleared };
}

/** Bot-Schutz der Warteliste. `id` ist `an` oder `aus`. */
export async function setWaitlistCaptchaAction(
  _prev: AdminActionState,
  formData: FormData,
): Promise<AdminActionState> {
  await requireAdmin();
  const [supabase, { locale, t }] = await Promise.all([createClient(), getT()]);
  const m = t.adminArea.settings;
  const enabled = formData.get('id') === 'an';
  // Ohne Schlüssel kann die Startseite niemanden prüfen, die Liste wäre zu.
  if (enabled && !TURNSTILE_SITE_KEY) return { error: m.captchaMissing };
  const { error } = await supabase.rpc('set_waitlist_captcha', { p_enabled: enabled });
  if (error) return { error: parseRpcError(error, locale)?.message ?? t.common.saveFailed };
  revalidatePath('/admin/einstellungen');
  return { done: enabled ? m.captchaSavedOn : m.captchaSavedOff };
}
