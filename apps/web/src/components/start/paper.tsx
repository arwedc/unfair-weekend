import type { CSSProperties, ReactNode } from 'react';

const TEETH = 10;
const teeth = Array.from({ length: TEETH * 2 + 1 }, (_, index) => {
  const x = 100 - (index / (TEETH * 2)) * 100;
  return `${x}% ${index % 2 === 0 ? 'calc(100% - 0.5rem)' : '100%'}`;
});

/** Abrisskante: Papier aus dem Nummernautomaten ist unten gezackt. */
export const TORN: CSSProperties = { clipPath: `polygon(0 0, 100% 0, ${teeth.join(', ')})` };

/** Was auf dem Zettel steht: „Nr. 241“ und darunter Platz für eine Zeile. */
export function PaperNumber({
  label,
  number,
  children,
}: {
  label: string;
  number: number | null;
  children?: ReactNode;
}) {
  // Vierstellige Nummern passen nur etwas kleiner auf den Zettel.
  const size = (number ?? 0) > 999 ? 'text-[2.625rem]' : 'text-[3.375rem]';
  return (
    <>
      <span className="block text-caption font-semibold">{label}</span>
      <span
        className={`block font-display ${size} font-black leading-none tracking-[-0.04em] tabular-nums`}
      >
        {number ?? '?'}
      </span>
      {children}
    </>
  );
}
