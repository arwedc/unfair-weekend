import { createClient } from '@supabase/supabase-js';
import { connection } from 'next/server';
import type { Database } from '@repo/shared';
import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from '@/lib/supabase/env';

/** So lange darf die Datenbank für die Antwort brauchen. */
const TIMEOUT_MS = 5000;

/** Fragt ab, was auch jeder Besucher ohne Anmeldung lesen darf. */
async function databaseAnswers(): Promise<boolean> {
  try {
    const supabase = createClient<Database>(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { error } = await supabase
      .rpc('get_settings')
      .abortSignal(AbortSignal.timeout(TIMEOUT_MS));
    if (error) console.error('Statusprüfung: Datenbank antwortet nicht.', error.message);
    return !error;
  } catch (error) {
    console.error('Statusprüfung: Datenbank nicht erreichbar.', error);
    return false;
  }
}

/**
 * Für einen Überwachungsdienst: 200, wenn Website und Datenbank antworten, sonst 503.
 * Die Adresse ist öffentlich, deshalb steht der Grund nur im Server-Protokoll.
 */
export async function GET(): Promise<Response> {
  await connection();
  const ok = await databaseAnswers();
  return Response.json(
    { status: ok ? 'ok' : 'error' },
    { status: ok ? 200 : 503, headers: { 'Cache-Control': 'no-store' } },
  );
}
