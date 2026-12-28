'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import {
  checkFactorCode,
  cleanFactorCode,
  DEVICE_NAME_MAX,
  type CodeCheck,
} from '@/lib/account/second-factor';
import { loginDestination } from '@/lib/account-home';
import { getAdminAccess } from '@/lib/auth';
import { getT } from '@/lib/i18n/locale';
import type { Messages } from '@/lib/i18n/messages';
import { loginUrl, NEXT_PARAM, safeNext } from '@/lib/safe-redirect';
import { createClient } from '@/lib/supabase/server';

export interface CodeState {
  error?: string;
}

export interface SetupState {
  step: 'name' | 'scan' | 'done';
  name?: string;
  /** Was die Authenticator-App braucht. Gibt es nur einmal, direkt nach dem Anlegen. */
  device?: { id: string; qr: string; secret: string; uri: string };
  error?: string;
}

function codeError(result: Exclude<CodeCheck, 'ok'>, t: Messages): string {
  if (result === 'wrong') return t.account.factor.codeWrong;
  return result === 'tooMany' ? t.account.errors.tooMany : t.account.errors.failed;
}

/** Nur Seiten im Admin-Bereich, sonst seine Startseite. */
const adminTarget = (formData: FormData) =>
  loginDestination({ role: 'admin' }, safeNext(formData.get(NEXT_PARAM))) ?? '/admin';

/** Zweiter Schritt der Anmeldung: der Code aus der Authenticator-App. */
export async function confirmCodeAction(_prev: CodeState, formData: FormData): Promise<CodeState> {
  const [access, { t }] = await Promise.all([getAdminAccess(), getT()]);
  if (!access) redirect(loginUrl(null, 'kein-admin'));

  const code = cleanFactorCode(formData.get('code'));
  if (!code) return { error: t.account.factor.codeFormat };

  const supabase = await createClient();
  const { data, error } = await supabase.auth.mfa.listFactors();
  if (error) return { error: t.account.errors.failed };
  const result = await checkFactorCode(
    supabase.auth.mfa,
    data.totp.map(({ id }) => id),
    code,
  );
  if (result !== 'ok') return { error: codeError(result, t) };
  redirect(adminTarget(formData));
}

/**
 * Gerät einrichten: erst benennen, dann den QR-Code scannen und mit einem Code bestätigen. Erst
 * danach zählt es. Aufgerufen aus den Einstellungen und, wenn der zweite Faktor Pflicht ist,
 * gleich nach der Anmeldung. Dort steht `weiter` im Formular, und es geht direkt in den Bereich.
 */
export async function setupDeviceAction(prev: SetupState, formData: FormData): Promise<SetupState> {
  const [access, { t }] = await Promise.all([getAdminAccess(), getT()]);
  if (!access) redirect(loginUrl(null, 'kein-admin'));
  const m = t.account.factor;
  const supabase = await createClient();

  const button = formData.get('schritt');
  if (button === 'abbrechen') return { step: 'name', name: prev.name };
  if (button === 'weiteres') return { step: 'name', name: '' };

  if (button === 'bestaetigen' && prev.device) {
    const code = cleanFactorCode(formData.get('code'));
    if (!code) return { ...prev, error: m.codeFormat };
    const result = await checkFactorCode(supabase.auth.mfa, [prev.device.id], code);
    if (result !== 'ok') return { ...prev, error: codeError(result, t) };
    if (formData.has(NEXT_PARAM)) redirect(adminTarget(formData));
    revalidatePath('/admin/einstellungen', 'layout');
    return { step: 'done', name: prev.name };
  }

  const name = String(formData.get('name') ?? '').trim();
  if (!name || name.length > DEVICE_NAME_MAX) return { step: 'name', name, error: m.nameMissing };

  // Angefangene, nie bestätigte Versuche wegräumen, sonst ist ihr Name vergeben.
  const { data: factors } = await supabase.auth.mfa.listFactors();
  for (const factor of factors?.all ?? []) {
    if (factor.status === 'unverified') {
      await supabase.auth.mfa.unenroll({ factorId: factor.id });
    }
  }

  const { data, error } = await supabase.auth.mfa.enroll({
    factorType: 'totp',
    friendlyName: name,
    issuer: m.issuer,
  });
  if (error) {
    if (error.code === 'mfa_factor_name_conflict')
      return { step: 'name', name, error: m.nameTaken };
    return { step: 'name', name, error: t.account.errors.failed };
  }
  const { qr_code: qr, secret, uri } = data.totp;
  return { step: 'scan', name, device: { id: data.id, qr, secret, uri } };
}
