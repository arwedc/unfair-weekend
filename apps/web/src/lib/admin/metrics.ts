import type { OfferCategory } from '@repo/shared';
import type { Locale } from '@repo/shared/i18n';
import { berlinDateKey } from '@repo/shared/utils';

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

const DAY_MS = 24 * 60 * 60 * 1000;

/** Rechnet mit Kalendertagen (`YYYY-MM-DD`). In UTC, damit die Zeitumstellung nichts verschiebt. */
function addDays(day: string, days: number): string {
  return new Date(Date.parse(`${day}T00:00:00Z`) + days * DAY_MS).toISOString().slice(0, 10);
}

/** Montag der Woche, in der der Tag liegt. */
export function mondayOf(day: string): string {
  const weekday = new Date(`${day}T00:00:00Z`).getUTCDay();
  return addDays(day, -((weekday + 6) % 7));
}

/** Ganze Kalenderwochen bis heute, die laufende zählt mit. */
export function metricRange(weeks: number, now: Date): { p_from: string; p_to: string } {
  const today = berlinDateKey(now);
  return { p_from: addDays(mondayOf(today), -7 * (weeks - 1)), p_to: today };
}

/** Wochen ohne Ereignisse fehlen in der Antwort. Für die Zeitachse kommen sie mit 0 dazu. */
export function fillWeeks(metrics: Pick<AdminMetrics, 'range' | 'by_week'>): WeekMetrics[] {
  const known = new Map(metrics.by_week.map((week) => [week.week_start, week]));
  const weeks: WeekMetrics[] = [];
  let start = mondayOf(metrics.range.from);
  while (start <= metrics.range.to) {
    weeks.push(known.get(start) ?? { ...NO_METRICS, week_start: start });
    start = addDays(start, 7);
  }
  return weeks;
}

/** Oberes Ende der Achse: eine runde, gerade Zahl, damit auch die Hälfte glatt ist. */
export function axisTop(max: number): number {
  const power = 10 ** Math.floor(Math.log10(Math.max(max, 1)));
  return Math.max(2, ([1, 2, 4, 6, 8].find((step) => step * power >= max) ?? 10) * power);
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
