'use client';

import { useId } from 'react';
import { PALETTE } from '@/components/figures/people.generated';
import { useT } from '@/lib/i18n/context';
import type { Mark } from '@/lib/queue/stamp';
import { PaperNumber, TORN } from './paper';

/** Hierhin gehört der Stempel, in Prozent von Breite und Höhe. */
export const STAMP_SPOT = { x: 60, y: 68 };

/**
 * Der abgerissene Zettel mit der eigenen Nummer. Wartet die Adresse auf ihre Bestätigung, ist unten
 * ein Feld für den Stempel frei, danach sitzt dort der Abdruck.
 */
export function OwnTicket({
  number,
  mark = null,
  open = false,
  className = '',
}: {
  number: number;
  mark?: Mark | null;
  /** Der Stempel fehlt noch. */
  open?: boolean;
  className?: string;
}) {
  const { t } = useT();
  return (
    <span
      className={`relative block w-32 bg-accent-solid px-3 pt-4 text-center text-ink ${
        open || mark ? 'h-44' : 'pb-6'
      } ${className}`}
      style={TORN}
    >
      <PaperNumber label={t.start.ticket.number} number={number} />
      {open && !mark ? (
        <span
          aria-hidden
          className="absolute size-20 -translate-x-1/2 -translate-y-1/2 rounded-full border-[2.5px] border-dashed border-ink/30"
          style={{ left: `${STAMP_SPOT.x}%`, top: `${STAMP_SPOT.y}%` }}
        />
      ) : null}
      {mark ? <Imprint mark={mark} /> : null}
    </span>
  );
}

/** Abdruck des Stempels: Ring mit Schrift, in der Mitte eine Kiepe. Die Farbe deckt nicht überall. */
function Imprint({ mark }: { mark: Mark }) {
  const { t } = useT();
  const id = useId();
  return (
    <svg
      viewBox="0 0 120 120"
      aria-hidden
      focusable="false"
      className="absolute size-[5.25rem] -translate-x-1/2 -translate-y-1/2 overflow-visible"
      style={{ left: `${mark.x}%`, top: `${mark.y}%`, rotate: `${mark.turn}deg` }}
    >
      <defs>
        <path id={`${id}-top`} d="M18.5 60a41.5 41.5 0 0 1 83 0" />
        <path id={`${id}-bottom`} d="M9.5 60a50.5 50.5 0 0 0 101 0" />
        <filter id={`${id}-ink`} x="-6%" y="-6%" width="112%" height="112%">
          <feTurbulence type="fractalNoise" baseFrequency="0.55" numOctaves="2" seed="8" />
          <feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -8 5.2" result="spots" />
          <feComposite in="SourceGraphic" in2="spots" operator="in" />
        </filter>
      </defs>
      <g filter={`url(#${id}-ink)`} fill="none" stroke={PALETTE.blueDeep} strokeLinecap="round">
        <circle cx="60" cy="60" r="57" strokeWidth="4.5" />
        <circle cx="60" cy="60" r="35" strokeWidth="2.5" />
        <g
          fill={PALETTE.blueDeep}
          stroke="none"
          className="font-display text-[15px] font-black tracking-[0.05em]"
        >
          <text textAnchor="middle">
            <textPath href={`#${id}-top`} startOffset="50%">
              {t.start.stamp.mark}
            </textPath>
          </text>
          <text textAnchor="middle">
            <textPath href={`#${id}-bottom`} startOffset="50%">
              KIEPN
            </textPath>
          </text>
        </g>
        <path d="M43 50h34M46 56l4 23h20l4-23" strokeWidth="4.5" strokeLinejoin="round" />
        <path d="M52 61h5m6 0h5m-13 7h5m6 0h3M53 43l-3-9m10 9V32m7 11 4-8" strokeWidth="3.5" />
      </g>
    </svg>
  );
}
