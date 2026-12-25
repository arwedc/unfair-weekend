'use client';

import { useState, type KeyboardEvent, type ReactNode } from 'react';
import { formatDate, formatPrice } from '@repo/shared/utils';
import { Card } from '@/components/ui';
import { useT } from '@/lib/i18n/context';
import { axisTicks, type PaymentTotals, type PaymentWeek } from '@/lib/zahlungen/weeks';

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
              className={`relative flex items-center justify-between gap-x-4 px-5 py-3 text-left transition-colors focus-visible:-outline-offset-2 md:block md:py-5 ${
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
        weeks={weeks}
        metric={metric}
        title={m.chart(m.metrics[name])}
        format={(value, options) => format(metric, value, options)}
      />
      {children}
    </Card>
  );
}

function WeeklyChart({
  weeks,
  metric,
  title,
  format,
}: {
  weeks: readonly PaymentWeek[];
  metric: Metric;
  title: string;
  format: (value: number, options?: { omitZeroCents: boolean }) => string;
}) {
  const { locale, t } = useT();
  const m = t.admin.weekly;
  const [active, setActive] = useState<number | null>(null);
  const values = weeks.map((week) => week[metric]);
  const highest = Math.max(0, ...values);
  const ticks = axisTicks(highest, metric === 'bookings' ? 1 : 100);
  const top = ticks.at(-1) ?? 1;
  const last = weeks.length - 1;
  const day = (week: PaymentWeek) =>
    formatDate(`${week.week_start}T12:00:00Z`, { withWeekday: false, locale });
  const current = active === null ? undefined : weeks[active];

  // Ein Tab-Stopp für das ganze Diagramm, mit den Pfeiltasten von Woche zu Woche.
  function moveFocus(event: KeyboardEvent<HTMLUListElement>) {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const next = Math.min(last, Math.max(0, (active ?? last) + step));
    event.currentTarget.querySelectorAll('button')[next]?.focus();
  }

  return (
    <figure className="px-5 pb-5 pt-5 sm:px-6">
      <figcaption className="font-sans text-subhead font-semibold text-text-primary">
        {title}
      </figcaption>
      <div className="@container mt-10 flex gap-3">
        <div aria-hidden className="relative h-52 text-caption text-text-tertiary">
          {/* Der breiteste Wert gibt der Achse ihre Breite. */}
          <span className="invisible whitespace-nowrap tabular-nums">
            {format(top, { omitZeroCents: true })}
          </span>
          {ticks.map((tick) => (
            <span
              key={tick}
              className="absolute right-0 translate-y-1/2 whitespace-nowrap tabular-nums"
              style={{ bottom: `${(tick / top) * 100}%` }}
            >
              {format(tick, { omitZeroCents: true })}
            </span>
          ))}
        </div>
        <div className="min-w-0 flex-1">
          <div className="relative h-52">
            {ticks.map((tick) => (
              <span
                key={tick}
                aria-hidden
                className={`absolute inset-x-0 border-t ${
                  tick === 0 ? 'border-border-strong' : 'border-border-subtle'
                }`}
                style={{ bottom: `${(tick / top) * 100}%` }}
              />
            ))}
            <ul
              aria-label={title}
              className="absolute inset-0 flex"
              onKeyDown={moveFocus}
              onPointerLeave={() => setActive(null)}
            >
              {weeks.map((week, index) => {
                const value = week[metric];
                return (
                  <li key={week.week_start} className="min-w-0 flex-1">
                    <button
                      type="button"
                      tabIndex={index === (active ?? last) ? 0 : -1}
                      aria-label={`${m.week(day(week))}: ${
                        metric === 'bookings' ? m.bookings(value) : format(value)
                      }`}
                      onPointerEnter={() => setActive(index)}
                      onFocus={() => setActive(index)}
                      onBlur={() => setActive(null)}
                      className="flex size-full items-end justify-center px-px focus-visible:outline-offset-0 @md:px-1"
                    >
                      <span
                        className={`w-full max-w-6 rounded-t-[4px] transition-[height,background-color] duration-300 motion-reduce:transition-none ${
                          active === index ? 'bg-gold-700' : 'bg-gold-500'
                        }`}
                        style={{ height: value > 0 ? `max(2px, ${(value / top) * 100}%)` : 0 }}
                      />
                    </button>
                  </li>
                );
              })}
            </ul>
            {current && active !== null ? (
              // Links und rechts am Rand rutscht das Schild nach innen, statt aus der Karte zu ragen.
              <div
                aria-hidden
                className="pointer-events-none absolute z-10 whitespace-nowrap rounded-input border border-border-subtle bg-surface-default px-3 py-2 shadow-md"
                style={{
                  left: `${((active + 0.5) / weeks.length) * 100}%`,
                  transform: `translateX(-${((active + 0.5) / weeks.length) * 100}%)`,
                  bottom: `calc(${(current[metric] / top) * 100}% + 8px)`,
                }}
              >
                <p className="text-subhead font-semibold text-text-primary">
                  {metric === 'bookings' ? m.bookings(current.bookings) : format(current[metric])}
                </p>
                <p className="text-footnote text-text-secondary">{m.week(day(current))}</p>
                {metric === 'bookings' ? null : (
                  <p className="text-footnote text-text-secondary">
                    {m.bookings(current.bookings)}
                  </p>
                )}
              </div>
            ) : null}
          </div>
          <div aria-hidden className="mt-2 flex h-4 text-caption text-text-tertiary">
            {weeks.map((week, index) => {
              // Ist es eng, steht nur unter jedem zweiten oder vierten Balken ein Datum.
              const fromEnd = last - index;
              const show =
                fromEnd % 4 === 0 ? '' : fromEnd % 2 === 0 ? '@max-md:hidden' : '@max-3xl:hidden';
              return (
                <span key={week.week_start} className="flex min-w-0 flex-1 justify-center">
                  <span className={`whitespace-nowrap tabular-nums ${show}`}>{day(week)}</span>
                </span>
              );
            })}
          </div>
        </div>
      </div>
    </figure>
  );
}
