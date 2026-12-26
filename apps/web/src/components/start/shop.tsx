'use client';

import { ArrowUp } from 'lucide-react';
import { formatDate, formatTime } from '@repo/shared/utils';
import { useT } from '@/lib/i18n/context';
import { pulledRemaining, shutterRest, splitRemaining } from '@/lib/queue/countdown';
import { useClock } from '@/lib/queue/use-clock';
import { useShutter } from '@/lib/queue/use-shutter';
import { Countdown, FlapWord } from './countdown';
import { ShopInterior } from './shop-interior';

/**
 * Der Laden, vor dem alle warten. Der Rollladen steht jeden Tag ein Stück weiter offen. Zieht man
 * ihn hoch, läuft der Countdown im Zeitraffer bis zum Start.
 */
export function Shop({
  launchAt,
  partners,
  serverNow,
  className = '',
}: {
  launchAt: string | null;
  /** Zahl der Partnerunternehmen, sie stehen als Waren im Regal. `null`, wenn sie fehlt. */
  partners: number | null;
  serverNow: number;
  className?: string;
}) {
  const { locale, t } = useT();
  const m = t.start.shop;
  const now = useClock(serverNow);
  const remaining = launchAt ? new Date(launchAt).getTime() - now : null;
  const rest = shutterRest(remaining);
  const shutter = useShutter(rest);

  const left = remaining === null ? null : splitRemaining(remaining);
  const wait = !left
    ? m.unpacking
    : left.days > 0
      ? m.days(left.days)
      : left.hours > 0
        ? m.hours(left.hours)
        : m.almost;

  return (
    <div className={`relative ${className}`}>
      {/* Schatten aus Papier hinter dem ganzen Haus */}
      <span
        aria-hidden
        className="absolute inset-0 -translate-y-3.5 translate-x-3 rounded-tl-xl rounded-tr-arc-xl bg-ghost"
      />
      <div className="absolute inset-0 flex flex-col rounded-tl-xl rounded-tr-arc-xl bg-accent-solid px-[6.5%] pt-[6%] text-ink">
        {/* Ist der Rollladen ganz oben, steht hier die Antwort statt des Datums. */}
        <div role="status" className="pr-[26%]">
          <p className="text-title3 sm:text-title2">
            {shutter.wide
              ? m.tooEarly
              : remaining === null
                ? m.opensSoon
                : remaining > 0
                  ? m.opensIn
                  : m.opensNow}
          </p>
          <p className="max-w-xs text-callout">
            {shutter.wide ? (
              wait
            ) : launchAt ? (
              <time dateTime={launchAt}>
                {m.date(formatDate(launchAt, { withYear: true, locale }), formatTime(launchAt))}
              </time>
            ) : (
              m.noDate
            )}
          </p>
        </div>
        {left && remaining !== null && remaining > 0 ? (
          <Countdown
            remaining={pulledRemaining(remaining, rest, shutter.open)}
            still={shutter.moving}
            className={`mt-4 w-max rounded-xl bg-ink px-4 pb-3 pt-4 text-text-inverse ${
              left.days > 99
                ? 'text-[clamp(1.625rem,8cqw,2.875rem)]'
                : 'text-[clamp(1.75rem,8.8cqw,3.25rem)]'
            }`}
          />
        ) : remaining === null ? (
          <FlapWord
            word={m.soon}
            className="mt-4 w-max rounded-xl bg-ink p-4 text-[clamp(2.75rem,14cqw,5rem)] text-text-inverse"
          />
        ) : null}

        <div data-opening className="relative mt-auto h-[56%] overflow-hidden rounded-t-lg">
          <ShopInterior
            partners={partners ?? 0}
            caption={partners === null ? null : m.shelf(partners)}
          />
          <Shutter open={shutter.open} text={m.closed} />
          <button
            type="button"
            aria-label={m.pullLabel}
            {...shutter.handle}
            className="absolute right-[10%] z-10 flex h-24 w-28 cursor-grab touch-none select-none flex-col items-center justify-end gap-2.5 pb-3 text-block-cream active:cursor-grabbing"
            style={{ bottom: `calc(${shutter.open * 100}% - 1.25rem)` }}
          >
            {shutter.used ? null : (
              <span className="flex items-center gap-1 text-subhead font-semibold">
                {m.pull}
                <ArrowUp aria-hidden className="size-4" />
              </span>
            )}
            <span
              className={`block h-4 w-16 rounded-full border-[5px] border-ink bg-accent-solid [--nudge:-6px] ${
                shutter.used ? '' : 'motion-safe:animate-nudge'
              }`}
            />
          </button>
        </div>
      </div>
      {partners ? (
        <p className="pointer-events-none absolute -right-1 -top-5 grid size-[6.75rem] rotate-[8deg] place-content-center justify-items-center rounded-full bg-block-coral text-center text-ink sm:-right-3 sm:-top-6 sm:size-32">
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

function Shutter({ open, text }: { open: number; text: string }) {
  return (
    <div
      aria-hidden
      className="absolute -inset-x-px inset-y-0 flex flex-col justify-end bg-ink will-change-transform"
      style={{ transform: `translateY(${-open * 100}%)` }}
    >
      <span className="absolute bottom-[38%] left-[7%] font-display lg:bottom-[14%] text-[clamp(2.5rem,13cqw,4.75rem)] font-black leading-none tracking-[-0.04em] text-block-cream">
        {text}
      </span>
      {/* Lamellen: Die Fugen laufen über die Schrift, sie ist also auf den Laden gemalt. */}
      <span className="absolute inset-0 bg-[repeating-linear-gradient(to_top,transparent_0_1.375rem,var(--color-ink-soft)_1.375rem_1.5rem)]" />
      <span className="relative h-3.5 bg-ink-soft" />
    </div>
  );
}
