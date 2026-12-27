import 'server-only';
import { cacheLife } from 'next/cache';
import { anonymousClient } from '@/lib/supabase/anonymous';
import { buildBoard, type Board } from './board';

/** Mehr gibt die Datenbank auf einmal nicht heraus. */
const LIMIT = 100;
const TIMEOUT_MS = 2500;

/** Die nächsten freien Angebote je Stadt, höchstens eine Minute alt. `null` bei einer Störung. */
export async function getBoard(): Promise<{ board: Board; asOf: number } | null> {
  'use cache';
  try {
    const { data, error } = await anonymousClient()
      .rpc('list_offers_v2', { p_only_available: true, p_limit: LIMIT })
      .abortSignal(AbortSignal.timeout(TIMEOUT_MS));
    if (error) throw error;
    cacheLife({ stale: 60, revalidate: 60, expire: 3600 });
    return { board: buildBoard(data, data.length < LIMIT), asOf: Date.now() };
  } catch (error) {
    console.error('Angebote nicht erreichbar.', error);
    // Kurz merken, damit nicht jeder Aufruf der Seite wieder wartet.
    cacheLife({ stale: 30, revalidate: 5, expire: 300 });
    return null;
  }
}
