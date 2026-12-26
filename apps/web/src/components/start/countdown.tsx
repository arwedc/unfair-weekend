'use client';

import { useState } from 'react';
import { splitRemaining, type Remaining } from '@/lib/queue/countdown';
import { useT } from '@/lib/i18n/context';

/** Eine Ziffer auf der Anzeigetafel. `still` lässt das Klappen weg, wenn die Zeit vorspult. */
function Flap({ char, still }: { char: string; still: boolean }) {
  const [state, setState] = useState({ now: char, before: char, folds: 0 });
  if (char !== state.now) {
    setState({ now: char, before: state.now, folds: still ? 0 : state.folds + 1 });
  }
  const { now, before, folds } = state;
  const folding = folds > 0;
  return (
    <span className="flap h-[1.42em] w-[0.86em] rounded-[0.14em] bg-ink-soft">
      <span className="flap-upper">{now}</span>
      <span className="flap-lower">{folding ? before : now}</span>
      {folding ? (
        <>
          <span key={`away-${folds}`} className="flap-upper flap-away">
            {before}
          </span>
          <span key={`home-${folds}`} className="flap-lower flap-home">
            {now}
          </span>
        </>
      ) : null}
    </span>
  );
}

const UNITS = [
  'days',
  'hours',
  'minutes',
  'seconds',
] as const satisfies readonly (keyof Remaining)[];

/** Restzeit als Fallblatt-Anzeige: Tage, Stunden, Minuten, Sekunden. */
export function Countdown({
  remaining,
  still = false,
  className = '',
}: {
  /** Millisekunden bis zum Start. */
  remaining: number;
  still?: boolean;
  className?: string;
}) {
  const { t } = useT();
  const parts = splitRemaining(remaining);
  return (
    <span
      aria-hidden
      className={`flex items-start gap-[0.34em] font-display font-black ${className}`}
    >
      {UNITS.map((unit) => (
        <span key={unit} className="block">
          <span className="flex gap-[0.07em] leading-none">
            {String(parts[unit])
              .padStart(2, '0')
              .split('')
              .map((char, index) => (
                <Flap key={index} char={char} still={still} />
              ))}
          </span>
          <span className="mt-[0.5em] block text-center font-sans text-[max(0.3em,0.6875rem)] font-medium leading-none tracking-normal text-sand-300">
            {t.start.units[unit]}
          </span>
        </span>
      ))}
    </span>
  );
}

/** Ein Wort auf derselben Tafel, solange das Datum fehlt. */
export function FlapWord({ word, className = '' }: { word: string; className?: string }) {
  return (
    <span
      aria-hidden
      className={`flex gap-[0.07em] font-display font-black leading-none ${className}`}
    >
      {word.split('').map((char, index) => (
        <Flap key={index} char={char} still />
      ))}
    </span>
  );
}
