'use server';

import { redirect } from 'next/navigation';
import { locationSignUpSchema, otpVerifySchema, profileSchema } from '@repo/shared';
import { translateValidationMessage } from '@repo/shared/i18n';
import { authFailure, cleanEmailCode } from '@/lib/account/password';
import { captchaOptions } from '@/lib/captcha';
import { getT } from '@/lib/i18n/locale';
import { createClient } from '@/lib/supabase/server';

export type SignUpField = 'first_name' | 'last_name' | 'email' | 'password' | 'code';

export interface SignUpState {
  errors: Partial<Record<SignUpField, string>>;
  formError?: string;
  notice?: string;
  /** Gesetzt, sobald der Zugang angelegt ist und nur noch der Code aus der E-Mail fehlt. */
  confirm?: string;
  /** Eingaben zum Wiederbefüllen nach einem Fehler, ohne das Passwort. */
  values?: { email: string; first_name: string; last_name: string };
}

export async function signUpAction(_prev: SignUpState, formData: FormData): Promise<SignUpState> {
  switch (formData.get('schritt')) {
    case 'bestaetigen':
      return confirmEmail(formData);
    case 'erneut':
      return resendCode(formData);
    case 'andere-adresse':
      return { errors: {} };
    default:
      return createAccess(formData);
  }
}

async function createAccess(formData: FormData): Promise<SignUpState> {
  const { locale, t } = await getT();
  const m = t.onboarding.signUp;
  const email = String(formData.get('email') ?? '').trim();
  const password = String(formData.get('password') ?? '');
  const firstName = String(formData.get('first_name') ?? '').trim();
  const lastName = String(formData.get('last_name') ?? '').trim();
  const values = { email, first_name: firstName, last_name: lastName };
  const credentials = locationSignUpSchema.safeParse({ email, password });
  const contact = profileSchema.safeParse({ first_name: firstName, last_name: lastName });

  if (!credentials.success || !contact.success) {
    const errors: SignUpState['errors'] = {};
    for (const issue of [
      ...(contact.success ? [] : contact.error.issues),
      ...(credentials.success ? [] : credentials.error.issues),
    ]) {
      const key = String(issue.path[0] ?? '') as SignUpField;
      errors[key] ??= translateValidationMessage(issue.message, locale);
    }
    return { errors, values };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email: credentials.data.email,
    password: credentials.data.password,
    options: {
      data: {
        account_type: 'standort',
        first_name: contact.data.first_name,
        last_name: contact.data.last_name,
        // Sprache der E-Mails
        locale,
      },
      ...captchaOptions(formData),
    },
  });

  if (error?.code === 'weak_password') return { errors: { password: m.weakPassword }, values };
  if (error?.code?.startsWith('over_')) return { errors: {}, formError: m.tooMany, values };
  if (error?.code === 'captcha_failed') {
    return { errors: {}, formError: t.account.errors.captcha, values };
  }
  if (error) return { errors: {}, formError: m.failed, values };

  if (data.session) redirect('/registrieren');
  // Bei bestehenden Konten meldet Supabase keinen Fehler, sondern ein Konto ohne Identitäten.
  if (data.user?.identities?.length === 0) return { errors: {}, formError: m.failed, values };
  return { errors: {}, confirm: credentials.data.email };
}

/** Bestätigt die Adresse mit dem Code aus der E-Mail. Danach ist der Zugang angemeldet. */
async function confirmEmail(formData: FormData): Promise<SignUpState> {
  const { locale, t } = await getT();
  const email = String(formData.get('email') ?? '');
  const parsed = otpVerifySchema.safeParse({ email, token: cleanEmailCode(formData.get('code')) });
  if (!parsed.success) {
    const issue = parsed.error.issues[0]?.message ?? '';
    return { errors: { code: translateValidationMessage(issue, locale) }, confirm: email };
  }
  const supabase = await createClient();
  const { error } = await supabase.auth.verifyOtp({ ...parsed.data, type: 'signup' });
  if (error?.code === 'otp_expired') {
    return { errors: { code: t.account.reset.codeWrong }, confirm: email };
  }
  if (error) return { errors: {}, formError: authFailure(error, t), confirm: email };
  redirect('/registrieren');
}

async function resendCode(formData: FormData): Promise<SignUpState> {
  const { t } = await getT();
  const email = String(formData.get('email') ?? '');
  const supabase = await createClient();
  const { error } = await supabase.auth.resend({
    type: 'signup',
    email,
    options: captchaOptions(formData),
  });
  return error
    ? { errors: {}, formError: authFailure(error, t), confirm: email }
    : { errors: {}, notice: t.account.reset.resent, confirm: email };
}
