'use client';

import { useState } from 'react';
import { splitRemaining, type Remaining } from '@/lib/queue/countdown';

/** Eine Ziffer auf der Anzeigetafel. */
export function Flap({ char }: { char: string }) {
  const [state, setState] = useState({ now: char, before: char, folds: 0 });
  if (char !== state.now) {
    setState({ now: char, before: state.now, folds: state.folds + 1 });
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

/** Zahl auf der Tafel mit ihrer Beschriftung. Ein Leerzeichen lässt das Blatt leer. */
export interface FlapGroup {
  chars: string;
  label: string;
}

const UNITS = [
  'days',
  'hours',
  'minutes',
  'seconds',
] as const satisfies readonly (keyof Remaining)[];

/** Restzeit in Millisekunden als Tage, Stunden, Minuten und Sekunden für die Tafel. */
export const countdownGroups = (
  remaining: number,
  labels: Record<keyof Remaining, string>,
): readonly FlapGroup[] => {
  const parts = splitRemaining(remaining);
  return UNITS.map((unit) => ({
    chars: String(parts[unit]).padStart(2, '0'),
    label: labels[unit],
  }));
};

/** Mehrere Zahlen als Fallblatt-Anzeige. Ändert sich eine, klappt nur ihr Blatt um. */
export function FlapBoard({
  groups,
  className = '',
}: {
  groups: readonly FlapGroup[];
  className?: string;
}) {
  return (
    <span
      aria-hidden
      className={`flex items-start gap-[0.34em] font-display font-black ${className}`}
    >
      {groups.map(({ chars, label }, place) => (
        <span key={place} className="block">
          <span className="flex gap-[0.07em] leading-none">
            {chars.split('').map((char, index) => (
              <Flap key={index} char={char} />
            ))}
          </span>
          <span className="mt-[0.5em] block min-h-[1em] text-center font-sans text-[max(0.3em,0.6875rem)] font-medium leading-none tracking-normal text-sand-300">
            {label}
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
        <Flap key={index} char={char} />
      ))}
    </span>
  );
}
