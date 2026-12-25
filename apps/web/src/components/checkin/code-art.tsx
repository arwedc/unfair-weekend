import { TicketCheck } from 'lucide-react';

/** Punkte zwischen den drei Ecken, Zeile für Zeile. Nur Muster, kein lesbarer QR-Code. */
const DOTS = [
  [6, 0],
  [8, 0],
  [7, 1],
  [6, 2],
  [8, 2],
  [6, 4],
  [7, 5],
  [0, 6],
  [2, 6],
  [3, 7],
  [5, 6],
  [6, 7],
  [8, 6],
  [10, 6],
  [12, 6],
  [14, 7],
  [1, 8],
  [4, 8],
  [7, 8],
  [9, 8],
  [11, 8],
  [13, 8],
  [6, 9],
  [8, 10],
  [10, 10],
  [12, 11],
  [14, 10],
  [7, 11],
  [6, 12],
  [9, 12],
  [11, 13],
  [13, 13],
  [8, 14],
  [10, 14],
  [14, 14],
  [6, 14],
] as const;

const CORNERS = [
  [0, 0],
  [10, 0],
  [0, 10],
] as const;

/** Flache Skizze der Code-Seite aus der App. Zeigt, wo QR-Code und Kurzcode stehen. */
export function CodeArt({ className = '' }: { className?: string }) {
  return (
    <div
      aria-hidden
      className={`relative select-none overflow-hidden bg-accent-solid ${className}`}
    >
      <span className="absolute -left-6 bottom-6 size-28 -rotate-12 rounded-[28px] bg-gold-300" />
      <span className="absolute -right-5 -top-7 size-28 rotate-12 rounded-[28px] bg-gold-300" />

      <div className="absolute left-1/2 top-7 w-44 -translate-x-1/2 rotate-[-4deg] rounded-[28px] bg-gold-900 p-2">
        <div className="rounded-[21px] bg-background-subtle px-3 pb-10 pt-3">
          <span className="mx-auto block h-1.5 w-10 rounded-full bg-gray-200" />
          <div className="mt-3 rounded-card bg-surface-default p-3 text-center">
            <svg viewBox="0 0 15 15" className="mx-auto size-24 text-text-primary">
              {CORNERS.map(([x, y]) => (
                <g key={`${x}-${y}`}>
                  <rect
                    x={x + 0.5}
                    y={y + 0.5}
                    width="4"
                    height="4"
                    rx="1.1"
                    fill="none"
                    stroke="currentColor"
                  />
                  <rect x={x + 1.75} y={y + 1.75} width="1.5" height="1.5" rx="0.4" />
                </g>
              ))}
              {DOTS.map(([x, y]) => (
                <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" rx="0.3" />
              ))}
            </svg>
            <span className="relative mt-3 inline-block px-1.5 font-display text-headline font-extrabold tracking-[0.12em] text-text-primary">
              <span className="absolute inset-x-0 bottom-0.5 top-2.5 -rotate-2 rounded-[4px] bg-gold-300" />
              <span className="relative">K7Q-4MX</span>
            </span>
          </div>
        </div>
      </div>

      <span className="absolute right-8 top-9 grid size-14 rotate-[9deg] place-items-center rounded-[18px] bg-surface-default text-text-primary">
        <TicketCheck className="size-7" />
      </span>
    </div>
  );
}
