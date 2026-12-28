import 'server-only';
import type { createClient } from '@/lib/supabase/server';

type Client = Awaited<ReturnType<typeof createClient>>;

/** Eingerichtete Geräte des angemeldeten Kontos (Kennungen). `null` bei einer Störung. */
export async function deviceIds(supabase: Client): Promise<string[] | null> {
  const { data, error } = await supabase.auth.mfa.listFactors();
  return error ? null : data.totp.map(({ id }) => id);
}

/**
 * Geräte, von denen diese Sitzung noch einen Code braucht. Leer, wenn es keine gibt oder der Code
 * schon da war. Mit eingerichtetem Gerät ändert Supabase ein Passwort sonst nicht.
 */
export async function missingDeviceIds(supabase: Client): Promise<string[] | null> {
  const { data } = await supabase.auth.getClaims();
  return data?.claims.aal === 'aal2' ? [] : deviceIds(supabase);
}
