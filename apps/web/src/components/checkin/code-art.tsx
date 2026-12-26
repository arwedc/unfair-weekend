import { Figure } from '@/components/figures/figure';
import { griff, lugt } from '@/components/figures/figures.generated';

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

/** Muster eines QR-Codes, nicht lesbar. */
export function QrArt({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 15 15" className={className}>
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
  );
}

/**
 * Skizze der Code-Seite aus der App: Der Kiepenkerl hält das Ticket. Zeigt, wo QR-Code und Kurzcode
 * stehen. Braucht mindestens 18rem Höhe, sonst ist der Kurzcode abgeschnitten.
 */
export function CodeArt({ className = '' }: { className?: string }) {
  return (
    <div
      aria-hidden
      className={`relative select-none overflow-hidden bg-accent-solid ${className}`}
    >
      <div className="absolute left-1/2 top-7 w-56 -translate-x-1/2 -rotate-3">
        <Figure figure={lugt} className="ml-3 w-40" />
        <div className="relative rounded-2xl rounded-tr-arc-md bg-surface-default px-4 pb-24 pt-7 text-center text-text-primary">
          {/* Die Finger liegen genau auf der Kante. */}
          <span className="absolute left-3 top-0 w-40">
            <Figure figure={griff} />
          </span>
          <QrArt className="mx-auto size-24" />
          <span className="mt-2.5 block font-display text-[1.625rem] font-black leading-none tracking-[0.06em]">
            K7Q-4MX
          </span>
        </div>
      </div>
    </div>
  );
}
