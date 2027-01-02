/** Lage der Figur: `x` ab dem linken Rand des Hauses und `y` über dem Gehweg, in Pixeln. */
export interface Position {
  x: number;
  y: number;
  /** Größe gegenüber den Leuten im Raum. */
  scale: number;
}

export interface Hop {
  to: Position;
  /** Wann sie dort ankommt, in Millisekunden ab dem Start. */
  until: number;
  /** So hoch ist der Bogen über der geraden Linie. Ohne Angabe bleibt sie stehen oder gleitet. */
  rise?: number;
  /**
   * Nur die erste Hälfte des Sprungs: Sie ist am Ende ganz oben und fliegt mit der Kamera, erst
   * langsam, dann schnell, dann wieder langsam.
   */
  up?: boolean;
}

/** Bilder je Sprung. Dazwischen rechnet der Browser geradeaus weiter. */
const STEPS = 14;

const mix = (from: number, to: number, part: number) => from + (to - from) * part;
const easeInOut = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);

export const toTransform = ({ x, y, scale }: Position): string =>
  `translate(${x.toFixed(1)}px, ${(-y).toFixed(1)}px) scale(${scale.toFixed(3)})`;

/** Sprünge hintereinander als Bilder für `Element.animate`. */
export function hopFrames(start: Position, hops: readonly Hop[]): Keyframe[] {
  const end = hops.at(-1)?.until ?? 0;
  const frames: Keyframe[] = [{ transform: toTransform(start), offset: 0 }];
  let from = start;
  let since = 0;
  for (const { to, until, rise = 0, up = false } of hops) {
    for (let step = 1; step <= STEPS; step++) {
      const part = step / STEPS;
      const along = up ? easeInOut(part) : part;
      const height = up
        ? mix(from.y, to.y, 1 - (1 - part) ** 2)
        : mix(from.y, to.y, part) + 4 * rise * part * (1 - part);
      frames.push({
        transform: toTransform({
          x: mix(from.x, to.x, along),
          y: height,
          scale: mix(from.scale, to.scale, along),
        }),
        offset: mix(since, until, part) / end,
      });
    }
    from = to;
    since = until;
  }
  return frames;
}
