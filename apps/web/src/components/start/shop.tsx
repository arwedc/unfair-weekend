'use client';

import type { ReactNode } from 'react';
import { formatDate, formatTime } from '@repo/shared/utils';
import { useT } from '@/lib/i18n/context';
import { useClock } from '@/lib/queue/use-clock';
import { countdownGroups, FlapBoard, FlapWord } from './countdown';

/** Das goldene Haus mit seinem Schild, der Tafel und dem Aufkleber der Partner. */
export function ShopHouse({
  title,
  text,
  board,
  partners,
  className = '',
  children,
}: {
  title: ReactNode;
  text: ReactNode;
  /** Fallblatt-Tafel unter der Schrift. */
  board: ReactNode;
  /** Zahl der Partnerunternehmen. `null`, wenn sie fehlt. */
  partners: number | null;
  className?: string;
  /** Was unten im Haus steht, füllt den Rest der Höhe. */
  children: ReactNode;
}) {
  const { t } = useT();
  return (
    <div data-house className={`relative ${className}`}>
      {/* Schatten aus Papier hinter dem ganzen Haus */}
      <span
        aria-hidden
        className="absolute inset-0 -translate-y-3.5 translate-x-3 rounded-tl-xl rounded-tr-arc-xl bg-ghost"
      />
      <div className="absolute inset-0 flex flex-col rounded-tl-xl rounded-tr-arc-xl bg-accent-solid px-[6.5%] pt-[6%] text-ink">
        <div className="pr-[26%]">
          <p className="text-title3 sm:text-title2">{title}</p>
          <p className="max-w-xs text-callout">{text}</p>
        </div>
        {board}
        {children}
      </div>
      {partners ? (
        <p className="pointer-events-none absolute -right-2 -top-5 grid size-[6.5rem] rotate-[8deg] place-content-center justify-items-center rounded-full bg-block-coral text-center text-ink sm:-right-3 sm:-top-6 sm:size-32">
          <strong className="font-display text-[2.25rem] font-black leading-none tracking-[-0.03em] sm:text-[2.75rem]">
            {partners}
          </strong>
          <span className="mt-0.5 w-[5.75rem] text-caption font-semibold leading-tight">
            {t.start.shop.partners(partners)}
          </span>
        </p>
      ) : null}
    </div>
  );
}

/** Was die Tafel zeigt, solange im Schaufenster gespielt wird. */
export interface Scoreboard {
  /** Leute in der Schlange. */
  people: number;
  seconds: number;
  /** Längste Schlange dieses Besuchs. Sie zählt, auch wenn danach wieder alle weglaufen. */
  best: number;
}

const twoDigits = (value: number) => String(Math.min(99, value)).padStart(2, '0');

/**
 * Der Laden, vor dem alle warten: oben der Countdown bis zum Start, darunter das Schaufenster.
 * Während dort gespielt wird, klappt die Tafel auf den Spielstand um.
 */
export function Shop({
  launchAt,
  partners,
  serverNow,
  score,
  className = '',
  children,
}: {
  launchAt: string | null;
  partners: number | null;
  serverNow: number;
  score: Scoreboard | null;
  className?: string;
  /** Das Schaufenster, füllt den Rest der Höhe. */
  children: ReactNode;
}) {
  const { locale, t } = useT();
  const m = t.start.shop;
  const now = useClock(serverNow);
  const remaining = launchAt ? new Date(launchAt).getTime() - now : null;
  const countdown = countdownGroups(remaining ?? 0, t.start.units);
  /** Gleich viele Blätter wie beim Countdown, damit die Tafel dabei nicht springt. */
  const groups = score
    ? [
        {
          chars: twoDigits(score.people).padStart(countdown[0]?.chars.length ?? 2),
          label: t.start.game.count,
        },
        { chars: twoDigits(score.best), label: t.start.game.best },
        { chars: '  ', label: '' },
        { chars: twoDigits(score.seconds), label: t.start.units.seconds },
      ]
    : countdown;

  return (
    <ShopHouse
      className={className}
      partners={partners}
      title={
        score
          ? t.start.game.title
          : remaining === null
            ? m.opensSoon
            : remaining > 0
              ? m.opensIn
              : m.opensNow
      }
      text={
        score ? (
          t.start.game.rule
        ) : launchAt ? (
          <time dateTime={launchAt}>
            {m.date(formatDate(launchAt, { withYear: true, locale }), formatTime(launchAt))}
          </time>
        ) : (
          m.noDate
        )
      }
      board={
        remaining === null && !score ? (
          <FlapWord
            word={m.soon}
            className="mt-4 w-max rounded-xl bg-ink p-4 text-[clamp(2.375rem,11.5cqw,5rem)] text-text-inverse"
          />
        ) : (
          <FlapBoard
            groups={groups}
            className={`mt-4 w-max rounded-xl bg-ink px-4 pb-3 pt-4 text-text-inverse ${
              (groups[0]?.chars.length ?? 2) > 2
                ? 'text-[clamp(1.625rem,8cqw,2.875rem)]'
                : 'text-[clamp(1.75rem,8.8cqw,3.25rem)]'
            }`}
          />
        )
      }
    >
      {children}
    </ShopHouse>
  );
}
