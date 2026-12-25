/**
 * Die Session aus dem Speicher des Geräts, ohne sie am Server zu erneuern.
 * Reicht, um zu wissen, wer angemeldet ist, und damit z. B. die eigenen Codes ohne Netz zu zeigen.
 * Für Anfragen sorgt weiter Supabase selbst für ein gültiges Token.
 */
import type { Session } from '@supabase/supabase-js';

import { secureStorage } from '@/lib/secure-session-storage';
import { SESSION_STORAGE_KEY } from '@/lib/supabase';

import { parseStoredSession } from './account';

export async function loadStoredSession(): Promise<Session | null> {
  try {
    return parseStoredSession(await secureStorage.getItem(SESSION_STORAGE_KEY));
  } catch {
    // Schlüsselbund gesperrt oder Inhalt beschädigt: Dann entscheidet Supabase.
    return null;
  }
}
