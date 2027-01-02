import type { CSSProperties } from 'react';
import { Drawing } from '@/components/figures/figure';
import { EVENING, SKYLINE } from '@/components/figures/figures.generated';
import { PALETTE } from '@/components/figures/people.generated';
import { PERSON_HEIGHT } from '@/lib/evening/moments';

/** Einheiten der Zeichnung als Länge. `--u` setzt die Szene. */
export const units = (value: number) => `calc(${value} * var(--u))`;

/** Stelle in der Szene: `x` vom linken Rand, `y` über dem Boden. */
export const at = (x: number, y = 0): CSSProperties => ({ left: units(x), bottom: units(y) });

/** Größe der Leute, für `Person` und `FreeSpot`. */
export const PERSON_SIZE: CSSProperties = { height: units(PERSON_HEIGHT) };

/** Eine Lage der Zeichnung an ihrem Platz. */
export function Piece({
  name,
  light,
  className = '',
}: {
  name: keyof typeof EVENING;
  /** Kommt mit der Dunkelheit, siehe `Sky`. */
  light?: 'day' | 'night';
  className?: string;
}) {
  const {
    image,
    at: [left, top, width, height],
  } = EVENING[name];
  return (
    <span
      aria-hidden
      data-light={light}
      className={`pointer-events-none absolute block ${light === 'night' ? 'opacity-0' : ''} ${className}`}
      style={{ ...at(left, -(top + height)), width: units(width), height: units(height) }}
    >
      <Drawing image={image} className="size-full max-w-none" />
    </span>
  );
}

const STARS = [
  [8, 14, 3],
  [31, 30, 2],
  [37, 9, 3],
  [46, 42, 2],
  [62, 12, 2],
  [70, 34, 3],
  [83, 8, 2],
] as const;

/**
 * Der Himmel vom Nachmittag bis in die Nacht. Alles mit `data-light` blendet `use-evening.ts` ein
 * oder aus: `red` ist die Dämmerung, `night` die Nacht, `day` das Gegenteil davon. Die Sonne
 * (`sun`) geht dabei unter.
 */
export function Sky() {
  return (
    <div
      aria-hidden
      className="absolute inset-0 overflow-hidden rounded-tl-2xl rounded-tr-arc-lg bg-block-gold lg:rounded-tr-arc-xl"
    >
      <span
        data-light="red"
        className="absolute inset-0 opacity-0"
        style={{ background: PALETTE.coralLight }}
      />
      <span
        data-light="sun"
        className="absolute bottom-[34%] left-[66%] size-20 rounded-full lg:left-[47%] lg:size-24"
        style={{ background: PALETTE.butter }}
      />
      <span
        data-light="night"
        className="absolute inset-0 opacity-0"
        style={{ background: PALETTE.blueDeep }}
      >
        {STARS.map(([left, top, size]) => (
          <span
            key={left}
            className="absolute rounded-full"
            style={{
              left: `${left}%`,
              top: `${top}%`,
              width: size * 1.5,
              height: size * 1.5,
              background: PALETTE.butter,
            }}
          />
        ))}
        <svg
          viewBox="0 0 40 40"
          className="absolute left-[74%] top-[9%] size-10 lg:left-[58%] lg:top-[12%] lg:size-12"
          fill={PALETTE.butter}
        >
          <path d="M26 3a18 18 0 1 0 11 25A15 15 0 0 1 26 3z" />
        </svg>
      </span>
    </div>
  );
}

/** Dächer und Türme von Münster und Köln am Ende der Straße. */
export function Skyline() {
  return (
    <span
      aria-hidden
      className="absolute bottom-0 bg-[length:auto_100%] bg-repeat-x opacity-50"
      style={{
        ...at(300),
        width: units(520),
        height: units(150),
        backgroundImage: `url(${SKYLINE.src})`,
        backgroundPositionX: units(-250),
      }}
    />
  );
}

/** Licht der Laterne, flach wie alles andere. */
export function LampLight() {
  return (
    <svg
      aria-hidden
      data-light="night"
      viewBox="0 0 200 280"
      className="pointer-events-none absolute opacity-0"
      style={{ ...at(552), width: units(200), height: units(280), fill: PALETTE.butter }}
    >
      <path fillOpacity=".16" d="M88 80h24l66 200H22z" />
      <circle cx="100" cy="64" r="48" fillOpacity=".2" />
    </svg>
  );
}
