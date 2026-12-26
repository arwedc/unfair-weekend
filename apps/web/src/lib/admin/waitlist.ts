import 'server-only';
import type { OfferCategory, Tables, WaitlistCity } from '@repo/shared';
import { createClient } from '@/lib/supabase/server';
import { likePattern, PAGE_SIZE } from './list';
import type { Page } from './queries';

/** Kennzahlen aus `get_waitlist_metrics()`. */
export interface WaitlistMetrics {
  people: number;
  /** Adresse über den Link in der Mail bestätigt. */
  confirmed: number;
  invited: number;
  last_24h: number;
  by_city: Partial<Record<WaitlistCity, number>>;
  by_category: Partial<Record<OfferCategory, number>>;
  /** Mail zum Start: verschickt, im Ausgang, noch nicht angestoßen (nur bestätigte Adressen). */
  launch_mails: { sent: number; queued: number; missing: number };
}

/** Ohne die Schlüssel zum Platz: Die darf niemand lesen, `*` lehnt die Datenbank deshalb ab. */
const COLUMNS =
  'number, email, city, figure, categories, locale, invited_by, created_at, confirmed_at, launch_mail_at';
export type WaitlistEntry = Pick<
  Tables<'waitlist_entries'>,
  | 'number'
  | 'email'
  | 'city'
  | 'figure'
  | 'categories'
  | 'locale'
  | 'invited_by'
  | 'created_at'
  | 'confirmed_at'
  | 'launch_mail_at'
>;

/** So viele Zeilen liefert die Schnittstelle höchstens auf einmal. */
const EXPORT_STEP = 1000;

function fail(error: { message: string }): never {
  throw new Error(`Warteliste konnte nicht geladen werden: ${error.message}`, { cause: error });
}

export async function getWaitlistMetrics(): Promise<WaitlistMetrics> {
  const { data, error } = await (await createClient()).rpc('get_waitlist_metrics');
  if (error) fail(error);
  return data as unknown as WaitlistMetrics;
}

/** Neueste zuerst. Eine Zahl sucht nach der Nummer, alles andere in der Adresse. */
export async function listWaitlist(search: string, page: number): Promise<Page<WaitlistEntry>> {
  const supabase = await createClient();
  let query = supabase.from('waitlist_entries').select(COLUMNS, { count: 'exact' });
  if (/^\d{1,9}$/.test(search)) query = query.eq('number', Number(search));
  else if (search) query = query.ilike('email', likePattern(search));
  const { data, error, count } = await query
    .order('number', { ascending: false })
    .range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);
  // Hinter der letzten Seite meldet PostgREST einen Fehler. Das ist kein Ausfall, nur leer.
  if (error?.code === 'PGRST103') return { rows: [], total: 0 };
  if (error) fail(error);
  return { rows: data, total: count ?? 0 };
}

/** Alle Einträge in der Reihenfolge der Schlange. */
export async function listWholeWaitlist(): Promise<WaitlistEntry[]> {
  const supabase = await createClient();
  const all: WaitlistEntry[] = [];
  for (;;) {
    const { data, error } = await supabase
      .from('waitlist_entries')
      .select(COLUMNS)
      .gt('number', all.at(-1)?.number ?? 0)
      .order('number')
      .limit(EXPORT_STEP);
    if (error) fail(error);
    if (data.length === 0) return all;
    all.push(...data);
  }
}
