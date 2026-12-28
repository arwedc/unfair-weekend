'use server';

import { emailSchema, newPasswordSchema, otpVerifySchema } from '@repo/shared';
import { translateValidationMessage } from '@repo/shared/i18n';
import { missingDeviceIds } from '@/lib/account/devices';
import {
  authFailure,
  cleanEmailCode,
  isFreshEmailSession,
  newPasswordError,
  revealsAccount,
} from '@/lib/account/password';
import { checkFactorCode, cleanFactorCode } from '@/lib/account/second-factor';
import { accountHome, type AccountRouting } from '@/lib/account-home';
import { captchaOptions } from '@/lib/captcha';
import { getT } from '@/lib/i18n/locale';
import { createClient } from '@/lib/supabase/server';

export interface ResetState {
  /**
   * `email`: Adresse eingeben. `code`: Code und neues Passwort. `password`: Der Code ist schon
   * eingelöst, nur das Passwort hat der Server noch abgelehnt. `done`: fertig.
   */
  step: 'email' | 'code' | 'password' | 'done';
  email: string;
  errors?: { email?: string; code?: string; password?: string };
  formError?: string;
  notice?: string;
  /** Das Konto hat einen zweiten Faktor. Beim Schritt `password` steht dessen Code in `code`. */
  factor?: boolean;
  /** Wohin es nach dem Ändern geht. `null` bei Nutzerkonten, die nur die App verwenden. */
  home?: string | null;
}

/**
 * Passwort zurücksetzen mit einem Code aus der E-Mail, genau wie in der App. Bewusst kein Link:
 * Der ginge nur in dem Browser, in dem er angefordert wurde, und viele lesen ihre E-Mails am Handy.
 */
export async function resetPasswordAction(
  prev: ResetState,
  formData: FormData,
): Promise<ResetState> {
  switch (formData.get('schritt')) {
    case 'anfordern':
      return requestCode(prev, formData);
    case 'andere-adresse':
      return { step: 'email', email: '' };
    default:
      return savePassword(prev, formData);
  }
}

const readEmail = (formData: FormData) =>
  String(formData.get('email') ?? '')
    .trim()
    .toLowerCase();

async function requestCode(prev: ResetState, formData: FormData): Promise<ResetState> {
  const { locale, t } = await getT();
  const email = readEmail(formData);
  const parsed = emailSchema.safeParse(email);
  if (!parsed.success) {
    const issue = parsed.error.issues[0]?.message ?? '';
    return { step: 'email', email, errors: { email: translateValidationMessage(issue, locale) } };
  }

  const again = prev.step === 'code';
  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(email, captchaOptions(formData));
  if (error && !revealsAccount(error)) {
    return { step: again ? 'code' : 'email', email, formError: authFailure(error, t) };
  }
  // Nicht anzeigen, aber festhalten: Sonst fällt ein erschöpftes E-Mail-Kontingent niemandem auf.
  if (error) console.error(`Passwort zurücksetzen: keine E-Mail verschickt (${error.code})`);
  return { step: 'code', email, ...(again ? { notice: t.account.reset.resent } : {}) };
}

async function savePassword(prev: ResetState, formData: FormData): Promise<ResetState> {
  const { locale, t } = await getT();
  const m = t.account.reset;
  const email = readEmail(formData);
  const password = String(formData.get('password') ?? '');
  const step = prev.step === 'password' ? 'password' : 'code';

  // Erst alles prüfen, dann den Code einlösen: Er gilt nur einmal.
  const parsedCode = otpVerifySchema.safeParse({
    email,
    token: cleanEmailCode(formData.get('code')),
  });
  const parsedPassword = newPasswordSchema.safeParse(password);
  const errors: NonNullable<ResetState['errors']> = {};
  if (step === 'code' && !parsedCode.success) {
    errors.code = translateValidationMessage(parsedCode.error.issues[0]?.message ?? '', locale);
  }
  if (!parsedPassword.success) {
    const issue = parsedPassword.error.issues[0]?.message ?? '';
    errors.password = translateValidationMessage(issue, locale);
  }
  if (errors.code || errors.password) return { step, email, errors, factor: prev.factor };

  const supabase = await createClient();
  if (step === 'code') {
    if (!parsedCode.success) return { step, email, formError: t.account.errors.failed };
    const { error } = await supabase.auth.verifyOtp({ ...parsedCode.data, type: 'recovery' });
    if (error?.code === 'otp_expired') return { step, email, errors: { code: m.codeWrong } };
    if (error) return { step, email, formError: authFailure(error, t) };
    // Mit zweitem Faktor fehlt noch dessen Code. Ohne ihn lehnt Supabase das neue Passwort ab.
    const devices = await missingDeviceIds(supabase);
    if (devices?.length) return { step: 'password', email, factor: true };
  } else {
    // Der Schritt kommt vom Browser und ist damit nur eine Behauptung. Es zählt die Sitzung.
    const { data } = await supabase.auth.getClaims();
    if (!isFreshEmailSession(data?.claims.amr, Date.now())) {
      return { step: 'email', email, formError: m.expired };
    }
    const devices = await missingDeviceIds(supabase);
    if (!devices) return { ...prev, errors: {}, formError: t.account.errors.failed };
    if (devices.length > 0) {
      const again = { step, email, factor: true } as const;
      const code = cleanFactorCode(formData.get('code'));
      if (!code) return { ...again, errors: { code: t.account.factor.codeFormat } };
      const check = await checkFactorCode(supabase.auth.mfa, devices, code);
      if (check === 'wrong') return { ...again, errors: { code: t.account.factor.codeWrong } };
      if (check !== 'ok') {
        const text = check === 'tooMany' ? t.account.errors.tooMany : t.account.errors.failed;
        return { ...again, formError: text };
      }
    }
  }

  const { error } = await supabase.auth.updateUser({ password });
  if (error) {
    const fieldError = newPasswordError(error, t);
    return fieldError
      ? { step: 'password', email, errors: { password: fieldError } }
      : { step: 'password', email, formError: authFailure(error, t) };
  }

  const { data: account, error: accountError } = await supabase.rpc('get_my_account');
  // Klappt die Abfrage nicht, leitet /login angemeldete Konten auf ihre Startseite weiter.
  const home = accountError ? '/login' : accountHome(account as unknown as AccountRouting | null);
  // Nutzerkonten gehören in die App. Das Passwort gilt trotzdem, nur hier bleibt niemand angemeldet.
  if (!home) await supabase.auth.signOut({ scope: 'local' });
  return { step: 'done', email, home };
}
