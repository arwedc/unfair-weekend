'use client';

import type { ReactNode } from 'react';
import { formatDate, formatTime } from '@repo/shared/utils';
import { useT } from '@/lib/i18n/context';
import { splitRemaining } from '@/lib/queue/countdown';
import { useClock } from '@/lib/queue/use-clock';
import { Countdown, FlapWord } from './countdown';

/** Der Laden, vor dem alle warten: oben der Countdown bis zum Start, darunter das Schaufenster. */
export function Shop({
  launchAt,
  partners,
  serverNow,
  className = '',
  children,
}: {
  launchAt: string | null;
  /** Zahl der Partnerunternehmen. `null`, wenn sie fehlt. */
  partners: number | null;
  serverNow: number;
  className?: string;
  /** Das Schaufenster, füllt den Rest der Höhe. */
  children: ReactNode;
}) {
  const { locale, t } = useT();
  const m = t.start.shop;
  const now = useClock(serverNow);
  const remaining = launchAt ? new Date(launchAt).getTime() - now : null;

  return (
    <div className={`relative ${className}`}>
      {/* Schatten aus Papier hinter dem ganzen Haus */}
      <span
        aria-hidden
        className="absolute inset-0 -translate-y-3.5 translate-x-3 rounded-tl-xl rounded-tr-arc-xl bg-ghost"
      />
      <div className="absolute inset-0 flex flex-col rounded-tl-xl rounded-tr-arc-xl bg-accent-solid px-[6.5%] pt-[6%] text-ink">
        <div className="pr-[26%]">
          <p className="text-title3 sm:text-title2">
            {remaining === null ? m.opensSoon : remaining > 0 ? m.opensIn : m.opensNow}
          </p>
          <p className="max-w-xs text-callout">
            {launchAt ? (
              <time dateTime={launchAt}>
                {m.date(formatDate(launchAt, { withYear: true, locale }), formatTime(launchAt))}
              </time>
            ) : (
              m.noDate
            )}
          </p>
        </div>
        {remaining === null ? (
          <FlapWord
            word={m.soon}
            className="mt-4 w-max rounded-xl bg-ink p-4 text-[clamp(2.75rem,14cqw,5rem)] text-text-inverse"
          />
        ) : remaining > 0 ? (
          <Countdown
            remaining={remaining}
            className={`mt-4 w-max rounded-xl bg-ink px-4 pb-3 pt-4 text-text-inverse ${
              splitRemaining(remaining).days > 99
                ? 'text-[clamp(1.625rem,8cqw,2.875rem)]'
                : 'text-[clamp(1.75rem,8.8cqw,3.25rem)]'
            }`}
          />
        ) : null}
        {children}
      </div>
      {partners ? (
        <p className="pointer-events-none absolute -right-2 -top-5 grid size-[6.5rem] rotate-[8deg] place-content-center justify-items-center rounded-full bg-block-coral text-center text-ink sm:-right-3 sm:-top-6 sm:size-32">
          <strong className="font-display text-[2.25rem] font-black leading-none tracking-[-0.03em] sm:text-[2.75rem]">
            {partners}
          </strong>
          <span className="mt-0.5 w-[5.75rem] text-caption font-semibold leading-tight">
            {m.partners(partners)}
          </span>
        </p>
      ) : null}
    </div>
  );
}
