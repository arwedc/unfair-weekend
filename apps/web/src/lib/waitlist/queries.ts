import 'server-only';
import { createClient } from '@supabase/supabase-js';
import { cacheLife, io } from 'next/cache';
import type { Database } from '@repo/shared';
import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from '@/lib/supabase/env';
import type { Waiter, Waitlist } from './types';

/** So lange wartet die Startseite höchstens auf die Datenbank. Danach kommt sie ohne Zahlen. */
const TIMEOUT_MS = 2500;

function anonymousClient() {
  return createClient<Database>(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

/** Uhrzeit dieses Aufrufs, damit Server und Browser den Countdown gleich zeichnen. */
export async function requestTime(): Promise<number> {
  await io();
  return Date.now();
}

/**
 * Stand und Schlange für alle Besucher, höchstens 30 Sekunden alt. `null`, wenn die Datenbank nicht
 * antwortet: Die Startseite erklärt dann alles ohne Zahlen, statt auszufallen.
 */
export async function getWaitlist(): Promise<Waitlist | null> {
  'use cache';
  try {
    const supabase = anonymousClient();
    const signal = AbortSignal.timeout(TIMEOUT_MS);
    const [status, figures] = await Promise.all([
      supabase.rpc('get_waitlist_status').abortSignal(signal).single(),
      supabase.rpc('list_waitlist_figures').abortSignal(signal),
    ]);
    if (status.error) throw status.error;
    if (figures.error) throw figures.error;
    cacheLife({ stale: 30, revalidate: 30, expire: 3600 });
    return {
      status: {
        launchAt: status.data.launch_at,
        people: status.data.people,
        muenster: status.data.people_muenster,
        koeln: status.data.people_koeln,
        nextNumber: status.data.next_number,
        partners: status.data.partners,
      },
      figures: figures.data,
    };
  } catch (error) {
    console.error('Warteliste nicht erreichbar.', error);
    // Kurz merken, damit nicht jeder Aufruf der Seite wieder wartet.
    cacheLife({ stale: 30, revalidate: 5, expire: 300 });
    return null;
  }
}

/** Eine Person zur Nummer, für Einladungslinks. `null` bei unbekannter Nummer oder Störung. */
export async function getWaiter(number: number): Promise<Waiter | null> {
  'use cache';
  try {
    const { data, error } = await anonymousClient()
      .rpc('get_waitlist_figure', { p_number: number })
      .abortSignal(AbortSignal.timeout(TIMEOUT_MS))
      .maybeSingle();
    if (error) throw error;
    cacheLife({ stale: 60, revalidate: 60, expire: 3600 });
    return data;
  } catch (error) {
    console.error('Einladung nicht erreichbar.', error);
    cacheLife({ stale: 30, revalidate: 5, expire: 300 });
    return null;
  }
}
