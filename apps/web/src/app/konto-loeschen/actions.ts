'use server';

import { createClient } from '@supabase/supabase-js';
import { emailSchema, otpVerifySchema, STORAGE_BUCKETS, type Database } from '@repo/shared';
import { translateValidationMessage } from '@repo/shared/i18n';
import { authFailure, cleanEmailCode, revealsAccount } from '@/lib/account/password';
import { captchaOptions } from '@/lib/captcha';
import { getT } from '@/lib/i18n/locale';
import { assertSupabaseEnv, SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from '@/lib/supabase/env';

export interface DeletionState {
  step: 'email' | 'code' | 'done';
  email: string;
  errors?: { email?: string; code?: string };
  formError?: string;
}

/**
 * Eigener Client ohne Cookies: Der Code öffnet eine Sitzung, die nur für das Löschen gilt. Im
 * Browser bleibt niemand angemeldet, und eine bestehende Anmeldung (Portal) bleibt unberührt.
 */
function createOneTimeClient() {
  assertSupabaseEnv();
  return createClient<Database>(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}

/** Konto ohne App löschen (Pflicht für den Play Store): Code per E-Mail, dann `delete_my_account`. */
export async function deleteAccountAction(
  _prev: DeletionState,
  formData: FormData,
): Promise<DeletionState> {
  const email = String(formData.get('email') ?? '')
    .trim()
    .toLowerCase();
  switch (formData.get('schritt')) {
    case 'anfordern':
      return requestCode(email, formData);
    case 'loeschen':
      return deleteAccount(email, formData.get('code'));
    default:
      return { step: 'email', email };
  }
}

async function requestCode(email: string, formData: FormData): Promise<DeletionState> {
  const { locale, t } = await getT();
  const parsed = emailSchema.safeParse(email);
  if (!parsed.success) {
    const issue = parsed.error.issues[0]?.message ?? '';
    return { step: 'email', email, errors: { email: translateValidationMessage(issue, locale) } };
  }
  const { error } = await createOneTimeClient().auth.signInWithOtp({
    email,
    options: { shouldCreateUser: false, ...captchaOptions(formData) },
  });
  // Ohne Konto lehnt Supabase ab (`otp_disabled`). Das bleibt im Protokoll, sonst ließe sich
  // abfragen, wer hier registriert ist.
  if (error && error.code !== 'otp_disabled' && !revealsAccount(error)) {
    return { step: 'email', email, formError: authFailure(error, t) };
  }
  if (error) console.error(`Konto löschen: keine E-Mail verschickt (${error.code})`);
  return { step: 'code', email };
}

async function deleteAccount(email: string, code: unknown): Promise<DeletionState> {
  const { locale, t } = await getT();
  const m = t.legal.deletion;
  const parsed = otpVerifySchema.safeParse({ email, token: cleanEmailCode(code) });
  if (!parsed.success) {
    const issue = parsed.error.issues[0]?.message ?? '';
    return { step: 'code', email, errors: { code: translateValidationMessage(issue, locale) } };
  }

  const supabase = createOneTimeClient();
  const { data, error } = await supabase.auth.verifyOtp({ ...parsed.data, type: 'email' });
  if (error?.code === 'otp_expired') return { step: 'code', email, errors: { code: m.codeWrong } };
  if (error) return { step: 'code', email, formError: authFailure(error, t) };

  // Rolle zuerst prüfen: Bei Partnern lehnt die Datenbank ab, dann soll auch kein Bild fehlen.
  const { data: account, error: accountError } = await supabase.rpc('get_my_account');
  const role = (account as { role?: string } | null)?.role;
  if (accountError || role !== 'nutzer') {
    await supabase.auth.signOut({ scope: 'local' });
    return { step: 'email', email, formError: accountError || !role ? m.failed : m.notPossible };
  }

  // Bilder kann die Datenbank nicht selbst entfernen, deshalb vorher.
  const userId = data.user?.id;
  if (userId) {
    const bucket = supabase.storage.from(STORAGE_BUCKETS.avatars);
    const { data: files } = await bucket.list(userId, { limit: 100 });
    if (files?.length) {
      const { error: removeError } = await bucket.remove(files.map((f) => `${userId}/${f.name}`));
      if (removeError) console.error('Konto löschen: Profilbild nicht entfernt', removeError.name);
    }
  }

  const { error: deleteError } = await supabase.rpc('delete_my_account');
  if (deleteError) {
    console.error(`Konto löschen gescheitert (${deleteError.code})`);
    await supabase.auth.signOut({ scope: 'local' });
    return { step: 'email', email, formError: m.failed };
  }
  return { step: 'done', email: '' };
}
