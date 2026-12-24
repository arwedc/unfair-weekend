'use server';

import { redirect } from 'next/navigation';
import { emailSchema } from '@repo/shared';
import { accountHome, type AccountRouting } from '@/lib/account-home';
import { getT } from '@/lib/i18n/locale';
import { NEXT_PARAM, safeNext } from '@/lib/safe-redirect';
import { createClient } from '@/lib/supabase/server';

export interface LoginState {
  error?: string;
  email?: string;
}

export async function login(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const { t } = await getT();
  const email = String(formData.get('email') ?? '').trim();
  const password = String(formData.get('password') ?? '');

  if (!emailSchema.safeParse(email).success || !password) {
    return { error: t.common.login.missing, email };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    return {
      error:
        error.code === 'email_not_confirmed' ? t.common.login.notConfirmed : t.common.login.wrong,
      email,
    };
  }

  const { data: accountData, error: accountError } = await supabase.rpc('get_my_account');
  const account = accountError ? null : (accountData as unknown as AccountRouting | null);
  const home = accountHome(account);

  // Die Website ist für Standorte und Admins. Nutzerkonten werden wieder abgemeldet.
  // Nur die Sitzung dieses Browsers: Die App auf dem Handy bleibt angemeldet.
  if (!home) {
    await supabase.auth.signOut({ scope: 'local' });
    return { error: t.common.login.noLocation, email };
  }

  // Rücksprung (z. B. gescannter QR-Link) nur für freigeschaltete Standorte.
  if (home === '/angebote') redirect(safeNext(formData.get(NEXT_PARAM)) ?? home);
  redirect(home);
}

/**
 * Meldet nur diesen Browser ab. Ein Standort hat einen gemeinsamen Zugang: Ohne
 * `scope: 'local'` flögen dabei auch alle Kolleginnen und Kollegen raus.
 */
export async function logout(): Promise<void> {
  const supabase = await createClient();
  await supabase.auth.signOut({ scope: 'local' });
  redirect('/login');
}
