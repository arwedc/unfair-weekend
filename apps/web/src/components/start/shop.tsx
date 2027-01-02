'use client';

import type { ReactNode } from 'react';
import { formatDate, formatTime } from '@repo/shared/utils';
import { useT } from '@/lib/i18n/context';
import { splitRemaining } from '@/lib/queue/countdown';
import { useClock } from '@/lib/queue/use-clock';
import { Countdown, FlapWord } from './countdown';

/** Umriss des Hauses, oben rechts der große Bogen. */
export const SILHOUETTE = 'rounded-tl-xl rounded-tr-arc-xl';

/** Die goldene Wand mit ihrem Schatten aus Papier, füllt das Haus. */
export function HouseWall() {
  return (
    <>
      <span
        aria-hidden
        className={`absolute inset-0 -translate-y-3.5 translate-x-3 bg-ghost ${SILHOUETTE}`}
      />
      <span aria-hidden className={`absolute inset-0 bg-accent-solid ${SILHOUETTE}`} />
    </>
  );
}

/** Schrift und Fallblatt-Tafel oben an der Wand. */
export function HouseSign({
  title,
  text,
  board,
}: {
  title: ReactNode;
  text: ReactNode;
  board: ReactNode;
}) {
  return (
    <>
      <div className="pr-[26%]">
        <p className="text-title3 sm:text-title2">{title}</p>
        <p className="max-w-xs text-callout">{text}</p>
      </div>
      {board}
    </>
  );
}

/** Aufkleber über dem Bogen: so viele Unternehmen machen mit. Ohne Zahl fehlt er. */
export function PartnerSticker({
  partners,
  className = '',
}: {
  partners: number | null;
  className?: string;
}) {
  const { t } = useT();
  return partners ? (
    <p
      className={`pointer-events-none absolute -right-2 -top-5 grid size-[6.5rem] rotate-[8deg] place-content-center justify-items-center rounded-full bg-block-coral text-center text-ink sm:-right-3 sm:-top-6 sm:size-32 ${className}`}
    >
      <strong className="font-display text-[2.25rem] font-black leading-none tracking-[-0.03em] sm:text-[2.75rem]">
        {partners}
      </strong>
      <span className="mt-0.5 w-[5.75rem] text-caption font-semibold leading-tight">
        {t.start.shop.partners(partners)}
      </span>
    </p>
  ) : null;
}

/** Der Laden ab dem Start. */
export function ShopHouse({
  partners,
  className = '',
  children,
  ...sign
}: {
  title: ReactNode;
  text: ReactNode;
  board: ReactNode;
  /** Zahl der Partnerunternehmen. `null`, wenn sie fehlt. */
  partners: number | null;
  className?: string;
  /** Was unten im Haus steht, füllt den Rest der Höhe. */
  children: ReactNode;
}) {
  return (
    <div className={`relative ${className}`}>
      <HouseWall />
      <div className="absolute inset-0 flex flex-col px-[6.5%] pt-[6%] text-ink">
        <HouseSign {...sign} />
        {children}
      </div>
      <PartnerSticker partners={partners} />
    </div>
  );
}

/** Schrift am Laden vor dem Start. Auf der Tafel läuft der Countdown, ohne Datum steht dort „Bald“. */
export function OpeningSign({
  launchAt,
  serverNow,
}: {
  launchAt: string | null;
  serverNow: number;
}) {
  const { locale, t } = useT();
  const m = t.start.shop;
  const now = useClock(serverNow);
  const remaining = launchAt ? new Date(launchAt).getTime() - now : null;
  return (
    <HouseSign
      title={remaining === null ? m.opensSoon : remaining > 0 ? m.opensIn : m.opensNow}
      text={
        launchAt ? (
          <time dateTime={launchAt}>
            {m.date(formatDate(launchAt, { withYear: true, locale }), formatTime(launchAt))}
          </time>
        ) : (
          m.noDate
        )
      }
      board={
        remaining === null ? (
          <FlapWord
            word={m.soon}
            className="mt-3.5 w-max rounded-xl bg-ink p-3.5 text-[clamp(2.25rem,11.5cqw,4rem)] text-text-inverse"
          />
        ) : (
          <Countdown
            remaining={remaining}
            className={`mt-3.5 w-max rounded-xl bg-ink px-4 pb-3 pt-4 text-text-inverse ${
              splitRemaining(remaining).days > 99
                ? 'text-[clamp(1.625rem,8cqw,2.625rem)]'
                : 'text-[clamp(1.75rem,8.8cqw,3rem)]'
            }`}
          />
        )
      }
    />
  );
}
