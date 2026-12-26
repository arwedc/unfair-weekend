import type { WaitlistCity } from '@repo/shared';

/**
 * Stufen bis zur Türmerstube von St. Lamberti (Angabe der Stadt Münster) und bis zur Plattform im
 * Südturm des Kölner Doms (Angabe von KölnTourismus).
 */
export const STEPS = { muenster: 298, koeln: 533 } as const satisfies Partial<
  Record<WaitlistCity, number>
>;

export type Point = readonly [x: number, y: number];

/** Treppe im Zickzack vom Boden bis `top`. Am Ende führt ein Absatz zum Turm bei `landing`. */
export function zigzag(
  {
    left,
    right,
    bottom,
    top,
    landing,
  }: Record<'left' | 'right' | 'bottom' | 'top' | 'landing', number>,
  flights: number,
): readonly Point[] {
  const points: Point[] = Array.from({ length: flights + 1 }, (_, index) => [
    index % 2 === 0 ? left : right,
    bottom + ((top - bottom) * index) / flights,
  ]);
  return [...points, [landing, top]];
}

/** Stelle auf dem Weg, `progress` von 0 (Boden) bis 1 (oben), und der Weg bis dorthin. */
export function along(points: readonly Point[], progress: number): { at: Point; path: Point[] } {
  const first = points[0] ?? [0, 0];
  const lengths = points.slice(1).map((point, index) => {
    const from = points[index] ?? first;
    return Math.hypot(point[0] - from[0], point[1] - from[1]);
  });
  let rest = lengths.reduce((sum, length) => sum + length, 0) * Math.min(1, Math.max(0, progress));
  const path: Point[] = [first];
  let at = first;
  for (const [index, length] of lengths.entries()) {
    const to = points[index + 1] ?? at;
    if (rest >= length) {
      at = to;
      path.push(to);
      rest -= length;
      continue;
    }
    if (rest > 0) {
      const part = rest / length;
      at = [at[0] + (to[0] - at[0]) * part, at[1] + (to[1] - at[1]) * part];
      path.push(at);
    }
    break;
  }
  return { at, path };
}
