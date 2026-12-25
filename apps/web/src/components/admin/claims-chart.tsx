'use client';

import { formatDate } from '@repo/shared/utils';
import { SeriesMark, WeeklyChart } from '@/components/weekly-chart';
import { formatCount, type WeekMetrics } from '@/lib/admin/metrics';
import { useT } from '@/lib/i18n/context';

/** Geholte und eingelöste Codes je Woche nebeneinander. */
export function ClaimsChart({ weeks }: { weeks: readonly WeekMetrics[] }) {
  const { locale, t } = useT();
  const m = t.adminArea.overview;
  const series = [
    { label: m.chartClaims, values: weeks.map((week) => week.claims) },
    { label: m.chartRedemptions, values: weeks.map((week) => week.redemptions) },
  ];
  const weekLabel = (index: number) => {
    const week = weeks[index]?.week_start;
    return week
      ? `${m.week} ${formatDate(`${week}T12:00:00Z`, { withWeekday: false, locale })}`
      : '';
  };
  const count = (values: readonly number[], index: number) =>
    formatCount(values[index] ?? 0, locale);

  return (
    <WeeklyChart
      title={m.chartTitle}
      weeks={weeks.map(({ week_start }) => week_start)}
      series={series}
      formatTick={(value) => formatCount(value, locale)}
      describe={(index) =>
        `${weekLabel(index)}: ${series
          .map(({ label, values }) => `${count(values, index)} ${label}`)
          .join(', ')}`
      }
      tooltip={(index) => (
        <>
          <p className="text-footnote text-text-secondary">{weekLabel(index)}</p>
          {/* In einer Zeile, damit das Schild auch über der höchsten Säule in die Karte passt. */}
          <p className="mt-0.5 flex gap-3 text-footnote text-text-secondary">
            {series.map(({ label, values }, position) => (
              <span key={label} className="flex items-center gap-1.5">
                <SeriesMark index={position} />
                <span className="font-semibold tabular-nums text-text-primary">
                  {count(values, index)}
                </span>
                {label}
              </span>
            ))}
          </p>
        </>
      )}
    />
  );
}
