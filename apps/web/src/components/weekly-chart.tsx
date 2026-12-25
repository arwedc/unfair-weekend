'use client';

import { useState, type KeyboardEvent, type ReactNode } from 'react';
import { formatDate } from '@repo/shared/utils';
import { useT } from '@/lib/i18n/context';
import { axisTicks } from '@/lib/weeks';

export interface ChartSeries {
  label: string;
  values: readonly number[];
}

/** Feste Reihenfolge. Die beiden Goldtöne sind als Paar auf Unterscheidbarkeit geprüft. */
const COLORS = ['bg-gold-500', 'bg-gold-700'] as const;

/** Ohne das sind die Säulen auf Papier und im Kontrastmodus unsichtbar: Dort fallen Flächen weg. */
const KEEP_COLOR = 'forced-color-adjust-none [print-color-adjust:exact]';

/** Nur jede wievielte Woche ein Datum bekommt, wenn höchstens `fits` Daten nebeneinander passen. */
const labelStep = (weeks: number, fits: number) => Math.max(1, Math.ceil(weeks / fits));

/**
 * Säulen je Woche für eine oder zwei Reihen mit derselben Einheit. Ein Schild nennt die Werte einer
 * Woche: beim Zeigen, beim Antippen und mit den Pfeiltasten. Darunter gehört immer eine Tabelle mit
 * allen Werten (`TableDisclosure`), für alle, die das Diagramm nicht sehen oder genaue Zahlen brauchen.
 */
export function WeeklyChart({
  title,
  weeks,
  series,
  smallest = 1,
  formatTick,
  describe,
  tooltip,
}: {
  title: string;
  /** Montage der Wochen als `YYYY-MM-DD`, die älteste zuerst. */
  weeks: readonly string[];
  /** Eine oder zwei Reihen, je ein Wert pro Woche. */
  series: readonly ChartSeries[];
  /** Kleinster sinnvoller Schritt der Achse, z. B. 1 Buchung oder 100 Cent. */
  smallest?: number;
  formatTick: (value: number) => string;
  /** Die Werte einer Woche in einem Satz, für Vorleseprogramme. */
  describe: (index: number) => string;
  /** Inhalt des Schilds. */
  tooltip: (index: number) => ReactNode;
}) {
  const { locale } = useT();
  const [active, setActive] = useState<number | null>(null);
  const highest = (index: number) => Math.max(0, ...series.map(({ values }) => values[index] ?? 0));
  const ticks = axisTicks(Math.max(0, ...weeks.map((_, index) => highest(index))), smallest);
  const top = ticks.at(-1) ?? 1;
  const last = weeks.length - 1;
  const single = series.length === 1;
  const steps = {
    narrow: labelStep(weeks.length, 6),
    medium: labelStep(weeks.length, 9),
    wide: labelStep(weeks.length, 16),
  };

  // Ein Tab-Stopp für das ganze Diagramm, mit den Pfeiltasten von Woche zu Woche.
  function moveFocus(event: KeyboardEvent<HTMLUListElement>) {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const next = Math.min(last, Math.max(0, (active ?? last) + step));
    event.currentTarget.querySelectorAll('button')[next]?.focus();
  }

  return (
    <figure className="break-inside-avoid px-5 pb-5 pt-5 sm:px-6">
      <figcaption className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
        <span className="font-sans text-subhead font-semibold text-text-primary">{title}</span>
        {single ? null : (
          <span className="flex gap-4 text-footnote text-text-secondary">
            {series.map(({ label }, index) => (
              <span key={label} className="flex items-center gap-1.5">
                <SeriesMark index={index} />
                {label}
              </span>
            ))}
          </span>
        )}
      </figcaption>
      <div className="@container mt-10 flex gap-3">
        <div aria-hidden className="relative h-52 text-caption text-text-tertiary">
          {/* Der breiteste Wert gibt der Achse ihre Breite. */}
          <span className="invisible whitespace-nowrap tabular-nums">{formatTick(top)}</span>
          {ticks.map((tick) => (
            <span
              key={tick}
              className="absolute right-0 translate-y-1/2 whitespace-nowrap tabular-nums"
              style={{ bottom: `${(tick / top) * 100}%` }}
            >
              {formatTick(tick)}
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
              {weeks.map((week, index) => (
                <li key={week} className="min-w-0 flex-1">
                  <button
                    type="button"
                    tabIndex={index === (active ?? last) ? 0 : -1}
                    aria-label={describe(index)}
                    onPointerEnter={() => setActive(index)}
                    onFocus={() => setActive(index)}
                    // Beim Antippen verschwindet der Zeiger sofort wieder. Das Schild soll bleiben.
                    onClick={() => setActive(index)}
                    onBlur={() => setActive(null)}
                    className={`flex size-full items-end justify-center gap-0.5 rounded-t-[6px] px-px focus-visible:outline-offset-0 @md:px-1 print:flex! ${
                      active === index && !single ? 'bg-background-muted' : ''
                    }`}
                  >
                    {series.map(({ label, values }, position) => {
                      const value = values[index] ?? 0;
                      return (
                        <span
                          key={label}
                          className={`w-full max-w-6 rounded-t-[4px] transition-[height,background-color] duration-300 motion-reduce:transition-none ${KEEP_COLOR} ${
                            single && active === index ? 'bg-gold-700' : COLORS[position]
                          }`}
                          style={{ height: value > 0 ? `max(2px, ${(value / top) * 100}%)` : 0 }}
                        />
                      );
                    })}
                  </button>
                </li>
              ))}
            </ul>
            {active === null ? null : (
              // Links und rechts am Rand rutscht das Schild nach innen, statt aus der Karte zu ragen.
              <div
                aria-hidden
                className="pointer-events-none absolute z-10 whitespace-nowrap rounded-input border border-border-subtle bg-surface-default px-3 py-2 shadow-md"
                style={{
                  left: `${((active + 0.5) / weeks.length) * 100}%`,
                  transform: `translateX(-${((active + 0.5) / weeks.length) * 100}%)`,
                  bottom: `calc(${(highest(active) / top) * 100}% + 8px)`,
                }}
              >
                {tooltip(active)}
              </div>
            )}
          </div>
          <div aria-hidden className="mt-2 flex h-4 text-caption text-text-tertiary">
            {weeks.map((week, index) => {
              // Von hinten gezählt, damit die laufende Woche immer ein Datum hat.
              const fromEnd = last - index;
              const hidden = [
                fromEnd % steps.narrow ? '@max-md:hidden' : '',
                fromEnd % steps.medium ? '@md:@max-3xl:hidden' : '',
                fromEnd % steps.wide ? '@3xl:hidden' : '',
              ].join(' ');
              return (
                <span key={week} className="flex min-w-0 flex-1 justify-center">
                  <span className={`whitespace-nowrap tabular-nums ${hidden}`}>
                    {formatDate(`${week}T12:00:00Z`, { withWeekday: false, locale })}
                  </span>
                </span>
              );
            })}
          </div>
        </div>
      </div>
    </figure>
  );
}

/** Farbfleck einer Reihe, für Legende und Schild. */
export function SeriesMark({ index }: { index: number }) {
  return (
    <span
      aria-hidden
      className={`size-2.5 shrink-0 rounded-[3px] ${KEEP_COLOR} ${COLORS[index]}`}
    />
  );
}
