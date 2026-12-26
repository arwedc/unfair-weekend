import type { CSSProperties, ReactNode } from 'react';

const TEETH = 10;
/** Zacken von links nach rechts: `[x in Prozent, Spitze]`. */
const teeth = Array.from(
  { length: TEETH * 2 + 1 },
  (_, index) => [(index / (TEETH * 2)) * 100, index % 2 === 1] as const,
);
const BOTTOM = [...teeth]
  .reverse()
  .map(([x, tip]) => `${x}% ${tip ? '100%' : 'calc(100% - 0.5rem)'}`)
  .join(', ');

/** Abrisskante: Papier aus dem Nummernautomaten ist unten gezackt. */
export const TORN: CSSProperties = { clipPath: `polygon(0 0, 100% 0, ${BOTTOM})` };

/** Abgerissen: Auch oben ist es gezackt. Was über `top` liegt, blieb im Automaten. */
export function tornOff(top: string): CSSProperties {
  const edge = teeth.map(([x, tip]) => `${x}% calc(${top} + ${tip ? '0.5rem' : '0rem'})`);
  return { clipPath: `polygon(${edge.join(', ')}, ${BOTTOM})` };
}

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
