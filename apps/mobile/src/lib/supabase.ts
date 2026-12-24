/**
 * Supabase-Client der App. Nutzt nur URL und Publishable Key, nie den Secret Key.
 * Alle Geschäftsregeln laufen serverseitig in RPCs; Fehler über parseRpcError aus @repo/shared übersetzen.
 */
import type { Database } from '@repo/shared/types';
import { createClient } from '@supabase/supabase-js';
import { AppState, Platform } from 'react-native';

import { env } from './env';
import { secureStorage } from './secure-session-storage';
import { installWebCrypto } from './web-crypto';

installWebCrypto();

/** Unter diesem Namen liegt die Session im Speicher (gleicher Wert wie der Standard von supabase-js). */
export const SESSION_STORAGE_KEY = `sb-${new URL(env.supabaseUrl).hostname.split('.')[0]}-auth-token`;

/** Länger warten hilft nicht: Der Server bricht Abfragen selbst nach wenigen Sekunden ab. */
const REQUEST_TIMEOUT_MS = 15_000;

export const supabase = createClient<Database>(env.supabaseUrl, env.supabasePublishableKey, {
  auth: {
    storage: secureStorage,
    storageKey: SESSION_STORAGE_KEY,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
    // Der Anmelde-Link bringt nur einen Einmal-Code mit. Einlösen kann ihn nur das Gerät,
    // auf dem die Anmeldung begonnen hat.
    flowType: 'pkce',
  },
  // Bei schlechtem Netz hängen Anfragen sonst minutenlang. So kommt „Keine Verbindung“.
  db: { timeout: REQUEST_TIMEOUT_MS },
});

// Token nur aktualisieren, solange die App im Vordergrund ist (Empfehlung der Supabase-Doku für React Native).
if (Platform.OS !== 'web') {
  AppState.addEventListener('change', (state) => {
    if (state === 'active') {
      void supabase.auth.startAutoRefresh();
    } else {
      void supabase.auth.stopAutoRefresh();
    }
  });
}
