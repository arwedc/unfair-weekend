'use server';

import { redirect } from 'next/navigation';
import { newPasswordSchema } from '@repo/shared';
import { translateValidationMessage } from '@repo/shared/i18n';
import { authFailure, newPasswordError } from '@/lib/account/password';
import { getMyEmail } from '@/lib/auth';
import { captchaOptions } from '@/lib/captcha';
import { getT } from '@/lib/i18n/locale';
import { createClient } from '@/lib/supabase/server';

export interface PasswordState {
  errors: { current?: string; password?: string };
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
  if (errors.current || errors.password) return { errors };

  // Mit dem aktuellen Passwort neu anmelden. Das prüft es und erfüllt zugleich die Einstellung
  // „Secure password change“, die eine frische Anmeldung verlangt.
  const supabase = await createClient();
  const { error: signInError } = await supabase.auth.signInWithPassword({
    email,
    password: current,
    options: captchaOptions(formData),
  });
  if (signInError?.code === 'invalid_credentials') {
    return { errors: { current: t.account.password.currentWrong } };
  }
  if (signInError) return { errors: {}, formError: authFailure(signInError, t) };

  // Supabase beendet dabei alle anderen Sitzungen des Kontos.
  const { error } = await supabase.auth.updateUser({ password, current_password: current });
  if (error) {
    const fieldError = newPasswordError(error, t);
    return fieldError
      ? { errors: { password: fieldError } }
      : { errors: {}, formError: authFailure(error, t) };
  }
  return { errors: {}, saved: true };
}
