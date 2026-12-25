import type { Locale } from '@repo/shared/i18n';
import { formatDate } from '@repo/shared/utils';
import { axisTop, formatCount, type WeekMetrics } from '@/lib/admin/metrics';
import type { Messages } from '@/lib/i18n/messages';

/** Beschriftet höchstens etwa sieben Wochen, sonst laufen die Daten ineinander. */
const labelEvery = (weeks: number) => (weeks <= 6 ? 1 : weeks <= 14 ? 2 : 4);

/**
 * Säulen je Woche: geholte Codes hell, eingelöste dunkel. Beide Goldtöne sind als geordnetes Paar
 * auf Unterscheidbarkeit geprüft. Alle Werte stehen zusätzlich in der Tabelle darunter.
 */
export function WeeklyChart({
  weeks,
  locale,
  t,
}: {
  weeks: WeekMetrics[];
  locale: Locale;
  t: Messages;
}) {
  const m = t.adminArea.overview;
  const top = axisTop(Math.max(0, ...weeks.map((week) => Math.max(week.claims, week.redemptions))));
  const sum = (key: 'claims' | 'redemptions') => weeks.reduce((total, w) => total + w[key], 0);
  const step = labelEvery(weeks.length);
  const day = (value: string) =>
    formatDate(`${value}T12:00:00Z`, { withWeekday: false, withYear: false, locale });
  const series = [
    { key: 'claims', label: m.chartClaims, color: 'bg-gold-500' },
    { key: 'redemptions', label: m.chartRedemptions, color: 'bg-gold-700' },
  ] as const;

  return (
    <figure className="p-5 sm:p-6">
      <figcaption className="mb-5 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
        <span className="text-headline text-text-primary">{m.chartTitle}</span>
        <span className="flex gap-4 text-footnote text-text-secondary">
          {series.map(({ key, label, color }) => (
            <span key={key} className="flex items-center gap-1.5">
              <span aria-hidden className={`size-2.5 rounded-[3px] ${color}`} />
              {label}
            </span>
          ))}
        </span>
      </figcaption>

      <div
        role="img"
        aria-label={m.chartAria(sum('claims'), sum('redemptions'), weeks.length)}
        className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3"
      >
        <div className="relative h-48 text-right text-caption tabular-nums text-text-tertiary">
          {/* Hält die Spalte so breit wie die größte Zahl. */}
          <span className="invisible">{formatCount(top, locale)}</span>
          {[1, 0.5, 0].map((part) => (
            <span
              key={part}
              className="absolute right-0 translate-y-1/2 leading-none"
              style={{ bottom: `${part * 100}%` }}
            >
              {formatCount(top * part, locale)}
            </span>
          ))}
        </div>
        <div className="relative h-48">
          {[1, 0.5, 0].map((part) => (
            <span
              key={part}
              className="absolute inset-x-0 h-px bg-border-subtle"
              style={{ bottom: `${part * 100}%` }}
            />
          ))}
          <div className="absolute inset-0 flex">
            {weeks.map((week, index) => (
              <div
                key={week.week_start}
                className="group relative flex h-full min-w-0 flex-1 items-end justify-center gap-0.5 rounded-t-[6px] px-0.5 hover:bg-background-muted sm:px-1.5"
              >
                {series.map(({ key, color }) => (
                  <span
                    key={key}
                    className={`w-full max-w-5 rounded-t-[4px] ${color}`}
                    style={{ height: `${(week[key] / top) * 100}%` }}
                  />
                ))}
                {/* Beim Zeigen mit der Maus. Am Rand rückt die Karte nach innen. */}
                <span
                  className={`pointer-events-none absolute bottom-full z-10 hidden whitespace-nowrap rounded-input border border-border-subtle bg-surface-default px-3 py-2 text-left text-footnote text-text-secondary shadow-card group-hover:block ${
                    index < weeks.length / 3
                      ? 'left-0'
                      : index >= (weeks.length * 2) / 3
                        ? 'right-0'
                        : 'left-1/2 -translate-x-1/2'
                  }`}
                >
                  <span className="block">
                    {m.week} {day(week.week_start)}
                  </span>
                  {series.map(({ key, label, color }) => (
                    <span key={key} className="mt-0.5 flex items-center gap-1.5">
                      <span className={`h-0.5 w-3 rounded-full ${color}`} />
                      <span className="font-semibold tabular-nums text-text-primary">
                        {formatCount(week[key], locale)}
                      </span>
                      {label}
                    </span>
                  ))}
                </span>
              </div>
            ))}
          </div>
        </div>
        <span />
        <div className="mt-2 flex text-caption tabular-nums text-text-tertiary">
          {weeks.map((week, index) => (
            <span key={week.week_start} className="relative h-4 min-w-0 flex-1">
              {/* Von hinten gezählt, damit die laufende Woche immer ein Datum hat. */}
              {(weeks.length - 1 - index) % step === 0 ? (
                <span className="absolute left-1/2 -translate-x-1/2 whitespace-nowrap">
                  {day(week.week_start)}
                </span>
              ) : null}
            </span>
          ))}
        </div>
      </div>
    </figure>
  );
}
