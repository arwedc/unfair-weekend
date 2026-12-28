'use server';

import { redirect } from 'next/navigation';
import { emailSchema, parseRpcError } from '@repo/shared';
import { loginError } from '@/lib/account/password';
import { secondFactorUrl } from '@/lib/account/second-factor';
import { captchaOptions } from '@/lib/captcha';
import { loginDestination, type AccountRouting } from '@/lib/account-home';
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
  const { error } = await supabase.auth.signInWithPassword({
    email,
    password,
    options: captchaOptions(formData),
  });
  if (error) return { error: loginError(error, t), email };

  const { data: accountData, error: accountError } = await supabase.rpc('get_my_account');
  const account = accountError ? null : (accountData as unknown as AccountRouting | null);
  const destination = loginDestination(account, safeNext(formData.get(NEXT_PARAM)));

  // Die Website ist für Standorte und Admins. Nutzerkonten werden wieder abgemeldet.
  // Nur die Sitzung dieses Browsers: Die App auf dem Handy bleibt angemeldet.
  if (!destination) {
    await supabase.auth.signOut({ scope: 'local' });
    // Antwortet die Datenbank nicht, sagt das nichts über das Konto aus.
    const unreachable = accountError && parseRpcError(accountError)?.code === 'UNBEKANNT';
    return { error: unreachable ? t.account.errors.failed : t.common.login.noLocation, email };
  }

  // Admins mit zweitem Faktor: gleich zum Code, danach geht es dorthin, wo sie hinwollten.
  if (account?.role === 'admin') {
    const { data: admin } = await supabase.rpc('get_admin_access').maybeSingle();
    if (admin && admin.access !== 'offen') redirect(secondFactorUrl(destination));
  }
  redirect(destination);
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
