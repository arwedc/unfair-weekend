'use client';

import { useState, type ReactNode } from 'react';
import { formatDate, formatPrice } from '@repo/shared/utils';
import { Card } from '@/components/ui';
import { WeeklyChart } from '@/components/weekly-chart';
import { useT } from '@/lib/i18n/context';
import type { PaymentTotals, PaymentWeek } from '@/lib/zahlungen/weeks';

const METRICS = [
  { key: 'gross_cents', name: 'revenue' },
  { key: 'bookings', name: 'bookings' },
  { key: 'refunded_cents', name: 'refunded' },
  { key: 'paid_out_cents', name: 'paidOut' },
  { key: 'commission_cents', name: 'commission' },
] as const satisfies readonly { key: keyof PaymentTotals; name: string }[];

type Metric = (typeof METRICS)[number]['key'];

/**
 * Kennzahlen der letzten Wochen. Ein Klick auf eine Zahl zeigt darunter ihren Verlauf, immer nur
 * einen auf einmal: Buchungen und Euro passen nicht auf dieselbe Achse. `children` ist die Tabelle
 * mit allen Werten, für alle, die das Diagramm nicht sehen oder genaue Zahlen brauchen.
 */
export function WeeklyOverview({
  weeks,
  totals,
  children,
}: {
  weeks: readonly PaymentWeek[];
  totals: PaymentTotals;
  children?: ReactNode;
}) {
  const { locale, t } = useT();
  const m = t.admin.weekly;
  const [metric, setMetric] = useState<Metric>('gross_cents');
  const format = (key: Metric, value: number, options?: { omitZeroCents: boolean }) =>
    key === 'bookings' ? String(value) : formatPrice(value, { locale, ...options });
  const name = METRICS.find(({ key }) => key === metric)?.name ?? 'revenue';

  const at = (index: number) => {
    const week = weeks[index];
    const value = week?.[metric] ?? 0;
    const bookings = m.bookings(week?.bookings ?? 0);
    return {
      week: m.week(
        week ? formatDate(`${week.week_start}T12:00:00Z`, { withWeekday: false, locale }) : '',
      ),
      value: metric === 'bookings' ? bookings : format(metric, value),
      bookings,
    };
  };

  return (
    <Card className="overflow-hidden">
      <div
        role="group"
        aria-label={m.choose}
        className="grid grid-cols-1 border-b border-border-subtle max-md:divide-y max-md:divide-border-subtle md:grid-cols-5 md:divide-x md:divide-border-subtle"
      >
        {METRICS.map(({ key, name: label }) => {
          const selected = key === metric;
          return (
            <button
              key={key}
              type="button"
              aria-pressed={selected}
              onClick={() => setMetric(key)}
              className={`relative flex items-center justify-between gap-x-4 px-5 py-3 text-left transition-colors focus-visible:-outline-offset-2 md:block md:py-5 print:flex! ${
                selected ? 'bg-accent-subtle' : 'hover:bg-background-muted'
              }`}
            >
              <span className="block text-callout text-text-secondary md:text-subhead">
                {m.metrics[label]}
              </span>
              <span className="block whitespace-nowrap font-display text-headline font-extrabold text-text-primary md:mt-1 xl:text-title3">
                {format(key, totals[key])}
              </span>
              <span
                aria-hidden
                className={`absolute bg-accent-solid max-md:inset-y-2 max-md:left-0 max-md:w-1 max-md:rounded-r-full md:inset-x-5 md:bottom-0 md:h-1 md:rounded-t-full ${
                  selected ? '' : 'opacity-0'
                }`}
              />
            </button>
          );
        })}
      </div>
      <WeeklyChart
        title={m.chart(m.metrics[name])}
        weeks={weeks.map(({ week_start }) => week_start)}
        series={[{ label: m.metrics[name], values: weeks.map((week) => week[metric]) }]}
        smallest={metric === 'bookings' ? 1 : 100}
        formatTick={(value) => format(metric, value, { omitZeroCents: true })}
        describe={(index) => `${at(index).week}: ${at(index).value}`}
        tooltip={(index) => {
          const { week, value, bookings } = at(index);
          return (
            <>
              <p className="text-subhead font-semibold text-text-primary">{value}</p>
              <p className="text-footnote text-text-secondary">{week}</p>
              {metric === 'bookings' ? null : (
                <p className="text-footnote text-text-secondary">{bookings}</p>
              )}
            </>
          );
        }}
      />
      {children}
    </Card>
  );
}
