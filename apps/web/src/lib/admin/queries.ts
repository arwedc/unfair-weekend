import 'server-only';
import type { Database, Tables } from '@repo/shared';
import { createClient } from '@/lib/supabase/server';
import { isUuid } from '@/lib/uuid';
import { likePattern, PAGE_SIZE } from './list';
import { metricRange, type AdminMetrics } from './metrics';
import type { OperatingStatus } from './operations';

/**
 * Abfragen der Admin-Seiten. Admins lesen Tabellen direkt (RLS), geändert wird nur über RPCs.
 * Jede Seite ruft vorher `requireAdmin()` auf.
 */

type Rpc = Database['public']['Functions'];

/** Die erzeugten Typen kennen bei Funktionen kein `null`, die Datenbank liefert es trotzdem. */
type Nullable<T, K extends keyof T> = Omit<T, K> & { [P in K]: T[P] | null };

/** Eine Seite einer Liste und die Zahl aller Treffer. */
export interface Page<T> {
  rows: T[];
  total: number;
}

function fail(what: string, error: { message: string }): never {
  throw new Error(`${what} konnten nicht geladen werden: ${error.message}`, { cause: error });
}

export async function getAdminMetrics(weeks: number): Promise<AdminMetrics> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc('get_admin_metrics', metricRange(weeks, new Date()));
  if (error) fail('Kennzahlen', error);
  return data as unknown as AdminMetrics;
}

export async function getOperatingStatus(): Promise<OperatingStatus> {
  const supabase = await createClient();
  const [status, email] = await Promise.all([
    supabase.rpc('get_operating_status'),
    supabase.rpc('get_email_status'),
  ]);
  const error = status.error ?? email.error;
  if (error) fail('Angaben zum Betrieb', error);
  return { ...(status.data as object), email: email.data } as unknown as OperatingStatus;
}

export type Partner = Pick<
  Tables<'locations'>,
  | 'id'
  | 'name'
  | 'status'
  | 'status_reason'
  | 'status_changed_at'
  | 'created_at'
  | 'account_user_id'
  | 'street'
  | 'postal_code'
  | 'city'
  | 'phone'
  | 'website'
> & { companyName: string; activeOffers: number };

/** Alle Standorte mit Entscheidung, nach Namen. Offene Anträge stehen unter /admin/standorte. */
export async function listPartners(): Promise<Partner[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('locations')
    .select(
      'id, name, status, status_reason, status_changed_at, created_at, account_user_id, street, postal_code, city, phone, website, companies(name), offers(count)',
    )
    .neq('status', 'pending')
    .eq('offers.status', 'aktiv')
    .gt('offers.ends_at', new Date().toISOString())
    .order('name');
  if (error) fail('Partner', error);
  return data.map(({ companies, offers, ...location }) => ({
    ...location,
    companyName: companies.name,
    activeOffers: offers[0]?.count ?? 0,
  }));
}

export interface PartnerOption {
  id: string;
  name: string;
}

/** Partner zur Auswahl im Filter. */
export async function listPartnerOptions(): Promise<PartnerOption[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('locations')
    .select('id, name')
    .neq('status', 'pending')
    .order('name');
  if (error) fail('Partner', error);
  return data;
}

export const OFFER_VIEWS = ['aktuell', 'vorbei', 'beendet'] as const;
export type OfferView = (typeof OFFER_VIEWS)[number];

export type AdminOffer = Tables<'offers'> & { locationName: string };

export async function listOffers({
  view,
  search,
  partner,
  page,
}: {
  view: OfferView;
  search: string;
  partner: string;
  page: number;
}): Promise<Page<AdminOffer>> {
  const supabase = await createClient();
  const now = new Date().toISOString();
  let query = supabase.from('offers').select('*, locations(name)', { count: 'exact' });
  if (view === 'beendet') query = query.neq('status', 'aktiv');
  else if (view === 'vorbei') query = query.eq('status', 'aktiv').lte('ends_at', now);
  else query = query.eq('status', 'aktiv').gt('ends_at', now);
  if (search) query = query.ilike('title', likePattern(search));
  if (isUuid(partner)) query = query.eq('location_id', partner);

  // Aktuelle: was als Nächstes stattfindet zuerst. Sonst das Letzte zuerst.
  const { data, error, count } = await query
    .order('relevant_at', { ascending: view === 'aktuell' })
    .order('id')
    .range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);
  // Hinter der letzten Seite meldet PostgREST einen Fehler. Das ist kein Ausfall, nur leer.
  if (error?.code === 'PGRST103') return { rows: [], total: 0 };
  if (error) fail('Angebote', error);
  return {
    rows: data.map(({ locations, ...offer }) => ({ ...offer, locationName: locations.name })),
    total: count ?? 0,
  };
}

export interface AdminReview {
  id: string;
  rating: number;
  comment: string | null;
  createdAt: string;
  hiddenAt: string | null;
  hiddenReason: string | null;
  locationId: string;
  locationName: string;
  authorId: string;
  authorName: string;
}

/** Alle oder nur ausgeblendete Bewertungen, neueste zuerst. */
export async function listReviews({
  hiddenOnly,
  partner,
  page,
}: {
  hiddenOnly: boolean;
  partner: string;
  page: number;
}): Promise<Page<AdminReview>> {
  const supabase = await createClient();
  let query = supabase
    .from('reviews')
    .select(
      'id, rating, comment, created_at, hidden_at, hidden_reason, user_id, location_id, locations(name), profiles!reviews_user_id_fkey(first_name, last_name)',
      { count: 'exact' },
    );
  if (hiddenOnly) query = query.not('hidden_at', 'is', null);
  if (isUuid(partner)) query = query.eq('location_id', partner);
  const { data, error, count } = await query
    .order('created_at', { ascending: false })
    .order('id')
    .range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);
  if (error?.code === 'PGRST103') return { rows: [], total: 0 };
  if (error) fail('Bewertungen', error);
  return {
    rows: data.map((review) => ({
      id: review.id,
      rating: review.rating,
      comment: review.comment,
      createdAt: review.created_at,
      hiddenAt: review.hidden_at,
      hiddenReason: review.hidden_reason,
      locationId: review.location_id,
      locationName: review.locations.name,
      authorId: review.user_id,
      authorName: [review.profiles.first_name, review.profiles.last_name].filter(Boolean).join(' '),
    })),
    total: count ?? 0,
  };
}

export interface ReviewReport {
  reason: Database['public']['Enums']['review_report_reason'];
  comment: string | null;
  created_at: string;
  /** Für die Antwort an die meldende Person. `null` nach Löschung ihres Kontos. */
  reporter_email: string | null;
}

export type ReportedReview = Nullable<
  Omit<Rpc['list_reported_reviews']['Returns'][number], 'reports'>,
  'comment'
> & { reports: ReviewReport[] };

/** Offene Meldungen, die älteste zuerst (höchstens 100 Bewertungen). */
export async function listReportedReviews(): Promise<ReportedReview[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc('list_reported_reviews');
  if (error) fail('Meldungen', error);
  return data as unknown as ReportedReview[];
}

export type AdminUser = Nullable<
  Rpc['list_users']['Returns'][number],
  'email' | 'first_name' | 'last_name' | 'location_name' | 'blocked_until'
> & {
  /** Grund einer Sperre durch einen Admin. `null`: nicht gesperrt oder nur wegen No-Shows. */
  blockReason: string | null;
};

export async function listUsers({
  search,
  onlyBlocked,
  page,
}: {
  search: string;
  onlyBlocked: boolean;
  page: number;
}): Promise<Page<AdminUser>> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc('list_users', {
    p_search: search,
    p_only_blocked: onlyBlocked,
    p_limit: PAGE_SIZE,
    p_offset: (page - 1) * PAGE_SIZE,
  });
  if (error) fail('Nutzer', error);
  const reasons = await listBlockReasons(
    data.filter((user) => user.blocked_until).map((user) => user.user_id),
  );
  return {
    rows: data.map((user) => ({ ...user, blockReason: reasons.get(user.user_id) ?? null })),
    total: data[0]?.total_count ?? 0,
  };
}

/** Gründe der Sperren, die ein Admin gesetzt hat und die noch laufen. */
async function listBlockReasons(userIds: string[]): Promise<Map<string, string>> {
  if (userIds.length === 0) return new Map();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('profiles')
    .select('id, admin_block_reason')
    .in('id', userIds)
    .gt('admin_blocked_until', new Date().toISOString());
  if (error) fail('Sperren', error);
  return new Map(data.map((profile) => [profile.id, profile.admin_block_reason ?? '']));
}

/** Eigene Geräte für den zweiten Faktor, das älteste zuerst. */
export async function getSecondFactorDevices(): Promise<
  { id: string; name: string; createdAt: string }[]
> {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.mfa.listFactors();
  if (error) fail('Geräte für den zweiten Faktor', error);
  return data.totp
    .map((factor) => ({
      id: factor.id,
      name: factor.friendly_name ?? '–',
      createdAt: factor.created_at,
    }))
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}

export async function getAdminSettings(): Promise<Tables<'settings'>> {
  const supabase = await createClient();
  const { data, error } = await supabase.from('settings').select('*').single();
  if (error) fail('Einstellungen', error);
  return data;
}
