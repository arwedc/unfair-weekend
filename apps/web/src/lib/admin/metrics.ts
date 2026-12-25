import type { OfferCategory } from '@repo/shared';
import type { Locale } from '@repo/shared/i18n';
import { berlinDateKey } from '@repo/shared/utils';
import { addDays, mondayOf } from '@/lib/weeks';

export interface MetricValues {
  views: number;
  claims: number;
  claimed_seats: number;
  cancellations: number;
  redemptions: number;
  redeemed_seats: number;
  no_shows: number;
  /** eingelöst / (geholt − storniert). `null`, solange es keine Codes gibt. */
  redemption_rate: number | null;
}

export type WeekMetrics = MetricValues & { week_start: string };
export type LocationMetrics = MetricValues & {
  location_id: string;
  location_name: string;
  company_name: string;
};
export type CategoryMetrics = MetricValues & { category: OfferCategory };

/** Antwort von `get_admin_metrics` (siehe docs/BACKEND.md). */
export interface AdminMetrics {
  range: { from: string; to: string };
  totals: Partial<MetricValues>;
  by_week: WeekMetrics[];
  by_location: LocationMetrics[];
  by_category: CategoryMetrics[];
  current: {
    active_offers: number;
    pending_locations: number;
    approved_locations: number;
    users: number;
    blocked_users: number;
    as_of: string;
  };
}

/** Wählbare Zeiträume in Wochen. Der erste gilt ohne Auswahl. */
export const METRIC_WEEKS = ['12', '4', '26'] as const;

export const NO_METRICS: MetricValues = {
  views: 0,
  claims: 0,
  claimed_seats: 0,
  cancellations: 0,
  redemptions: 0,
  redeemed_seats: 0,
  no_shows: 0,
  redemption_rate: null,
};

/** Ganze Kalenderwochen bis heute, die laufende zählt mit. */
export function metricRange(weeks: number, now: Date): { p_from: string; p_to: string } {
  const today = berlinDateKey(now);
  return { p_from: addDays(mondayOf(today), -7 * (weeks - 1)), p_to: today };
}

/** „1.234“ auf Deutsch, „1,234“ auf Englisch. */
export function formatCount(value: number, locale: Locale): string {
  return new Intl.NumberFormat(locale === 'de' ? 'de-DE' : 'en-GB').format(value);
}

/** „94 %“, auf ganze Prozent. Ohne Codes ein Strich. */
export function formatRate(rate: number | null | undefined, locale: Locale): string {
  if (rate === null || rate === undefined) return '–';
  const percent = Math.round(rate * 100);
  return locale === 'de' ? `${percent} %` : `${percent}%`;
}
