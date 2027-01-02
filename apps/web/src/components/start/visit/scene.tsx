import type { ComponentProps, CSSProperties, ReactNode } from 'react';
import { Drawing } from '@/components/figures/figure';
import type { ScenePiece } from '@/components/figures/figures.generated';
import { FEET, PERSON_HEIGHT, ROOM_WIDTH } from '@/lib/visit/rooms';
import { Person } from '../person';
import { SILHOUETTE } from '../shop';
import styles from './visit.module.css';

/** Einheiten der Zeichnung als Länge. `--r` setzt das Haus. */
export const units = (value: number) => `calc(${value} * var(--r))`;

/** Stelle im Raum: `x` von 0 bis 560, `y` über dem Boden. Breite Häuser zeigen links und rechts mehr. */
export const at = (x: number, y = 0): CSSProperties => ({
  left: `calc(50% + ${x - ROOM_WIDTH / 2} * var(--r))`,
  bottom: units(y),
});

/** Größe der Leute, für `Person` und `FreeSpot`. */
export const PERSON_SIZE: CSSProperties = { height: units(PERSON_HEIGHT) };

/** Eine Lage des Raums, endet am Umriss des Hauses. Mit `over` ragt sie darüber hinaus. */
export function Layer({ over = false, children }: { over?: boolean; children: ReactNode }) {
  const content = <div className={styles.zoom}>{children}</div>;
  return over ? (
    content
  ) : (
    <div className={`absolute inset-0 overflow-hidden ${SILHOUETTE}`}>{content}</div>
  );
}

/** Ein Teil der Zeichnung an seinem Platz. `x` und `y` verschieben es, `y` nach oben. */
export function Piece({
  piece: {
    image,
    at: [left, top, width, height],
  },
  x = 0,
  y = 0,
  className = '',
  style,
}: {
  piece: ScenePiece;
  x?: number;
  y?: number;
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <span
      className={`absolute block ${className}`}
      style={{
        ...at(x + left, y - (top + height)),
        width: units(width),
        height: units(height),
        ...style,
      }}
    >
      <Drawing image={image} priority className="size-full max-w-none" />
    </span>
  );
}

/** Jemand im Raum. `lean` neigt die ganze Person, in Grad. */
export function Guest({
  x,
  y = FEET,
  lean = 0,
  className = '',
  ...person
}: { x: number; y?: number; lean?: number } & ComponentProps<typeof Person>) {
  return (
    <div className="absolute -translate-x-1/2" style={at(x, y)}>
      <div
        data-guest
        className={className}
        style={{ ...PERSON_SIZE, rotate: lean ? `${lean}deg` : undefined }}
      >
        <Person {...person} className="h-full" />
      </div>
    </div>
  );
}
