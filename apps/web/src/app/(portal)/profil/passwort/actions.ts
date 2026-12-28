'use server';

import { redirect } from 'next/navigation';
import { newPasswordSchema } from '@repo/shared';
import { translateValidationMessage } from '@repo/shared/i18n';
import { deviceIds } from '@/lib/account/devices';
import { authFailure, newPasswordError } from '@/lib/account/password';
import { checkFactorCode, cleanFactorCode } from '@/lib/account/second-factor';
import { getMyEmail } from '@/lib/auth';
import { captchaOptions } from '@/lib/captcha';
import { getT } from '@/lib/i18n/locale';
import { anonymousClient } from '@/lib/supabase/anonymous';
import { createClient } from '@/lib/supabase/server';

export interface PasswordState {
  errors: { current?: string; password?: string; code?: string };
  formError?: string;
  saved?: boolean;
}

/** Eigenes Passwort ändern. Gilt für jedes angemeldete Konto der Website, auch für Admins. */
export async function changePasswordAction(
  _prev: PasswordState,
  formData: FormData,
): Promise<PasswordState> {
  const [email, { locale, t }] = await Promise.all([getMyEmail(), getT()]);
  if (!email) redirect('/login');

  const current = String(formData.get('current') ?? '');
  const password = String(formData.get('password') ?? '');
  const parsed = newPasswordSchema.safeParse(password);
  const errors: PasswordState['errors'] = {};
  if (!current) errors.current = t.account.password.currentMissing;
  if (!parsed.success) {
    const issue = parsed.error.issues[0]?.message ?? '';
    errors.password = translateValidationMessage(issue, locale);
  } else if (password === current) {
    errors.password = t.account.errors.samePassword;
  }

  const supabase = await createClient();
  const devices = await deviceIds(supabase);
  if (!devices) return { errors: {}, formError: t.account.errors.failed };
  const code = cleanFactorCode(formData.get('code'));
  if (devices.length > 0 && !code) errors.code = t.account.factor.codeFormat;
  if (errors.current || errors.password || errors.code) return { errors };

  // Mit dem aktuellen Passwort neu anmelden. Das prüft es und erfüllt zugleich die Einstellung
  // „Secure password change“, die eine frische Anmeldung verlangt. Mit zweitem Faktor nebenher:
  // Die neue Anmeldung gilt erst mit Code, und ein falscher soll niemanden hinauswerfen.
  const session = devices.length > 0 ? anonymousClient() : supabase;
  const { error: signInError } = await session.auth.signInWithPassword({
    email,
    password: current,
    options: captchaOptions(formData),
  });
  if (signInError?.code === 'invalid_credentials') {
    return { errors: { current: t.account.password.currentWrong } };
  }
  if (signInError) return { errors: {}, formError: authFailure(signInError, t) };
  if (devices.length > 0 && code) {
    const check = await checkFactorCode(session.auth.mfa, devices, code);
    if (check === 'wrong') return { errors: { code: t.account.factor.codeWrong } };
    if (check !== 'ok') {
      const text = check === 'tooMany' ? t.account.errors.tooMany : t.account.errors.failed;
      return { errors: {}, formError: text };
    }
  }

  // Supabase beendet dabei alle anderen Sitzungen des Kontos.
  const { error } = await session.auth.updateUser({ password, current_password: current });
  if (error) {
    const fieldError = newPasswordError(error, t);
    return fieldError
      ? { errors: { password: fieldError } }
      : { errors: {}, formError: authFailure(error, t) };
  }
  if (session !== supabase) {
    // Die bisherige Sitzung dieses Browsers ist damit auch beendet, ab jetzt gilt die neue.
    const { data } = await session.auth.getSession();
    if (data.session) await supabase.auth.setSession(data.session);
  }
  return { errors: {}, saved: true };
}
