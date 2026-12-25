'use server';

import { redirect } from 'next/navigation';
import { locationSignUpSchema, profileSchema } from '@repo/shared';
import { translateValidationMessage } from '@repo/shared/i18n';
import { getT } from '@/lib/i18n/locale';
import { createClient } from '@/lib/supabase/server';

export type SignUpField = 'first_name' | 'last_name' | 'email' | 'password';

export interface SignUpState {
  errors: Partial<Record<SignUpField, string>>;
  formError?: string;
  /** Eingaben zum Wiederbefüllen nach einem Fehler, ohne das Passwort. */
  values?: { email: string; first_name: string; last_name: string };
}

export async function signUpAction(_prev: SignUpState, formData: FormData): Promise<SignUpState> {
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
      },
    },
  });

  if (error?.code === 'weak_password') return { errors: { password: m.weakPassword }, values };
  if (error?.code?.startsWith('over_')) return { errors: {}, formError: m.tooMany, values };
  if (error) return { errors: {}, formError: m.failed, values };

  // Ohne Bestätigungsmail: Supabase liefert direkt eine Session. Fehlt sie trotzdem
  // (z. B. weil „Confirm email“ im Projekt wieder an ist), gleich anmelden.
  if (!data.session) {
    const { error: signInError } = await supabase.auth.signInWithPassword(credentials.data);
    if (signInError) {
      const text =
        signInError.code === 'email_not_confirmed' ? t.common.login.notConfirmed : m.failed;
      return { errors: {}, formError: text, values };
    }
  }
  redirect('/registrieren');
}
