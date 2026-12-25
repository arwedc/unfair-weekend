import 'server-only';
import { requireAdmin } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';

/** Admin-Prüfung für Seiten und Server Actions. Das Rollenrecht kommt frisch aus der DB. */
export async function requirePaymentAdmin() {
  await requireAdmin();
  return createClient();
}
