import 'server-only';
import { createClient } from '@supabase/supabase-js';
import type { Database } from '@repo/shared';
import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from './env';

/** Zugriff ohne Anmeldung für öffentliche Daten, die für alle gleich sind und sich zwischenspeichern lassen. */
export function anonymousClient() {
  return createClient<Database>(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
