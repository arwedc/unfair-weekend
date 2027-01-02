/**
 * Die Vase auf der Töpferscheibe: Sie wächst aus einem Klumpen, eiert dabei immer stärker und sackt
 * am Ende zusammen. Dann geht es von vorn los. Maße in Einheiten der Zeichnung, die Scheibe liegt
 * bei y = 0, oben ist negativ.
 */
type Profile = readonly (readonly [height: number, half: number])[];

/** So lange dauert eine Vase, in Sekunden. */
export const TURN = 7.2;

/** Umrisse von unten nach oben, alle mit gleich vielen Punkten. */
const LUMP: Profile = [
  [0, 31],
  [8, 36],
  [17, 36],
  [26, 29],
  [32, 17],
  [34, 8],
];
const VASE: Profile = [
  [0, 20],
  [20, 33],
  [44, 35],
  [70, 19],
  [88, 13],
  [102, 21],
];

const clamp = (value: number) => Math.min(1, Math.max(0, value));
const smooth = (value: number) => {
  const t = clamp(value);
  return t * t * (3 - 2 * t);
};

/** Wie weit die Vase ist (0 Klumpen, 1 fertig) und wie schief sie hängt (0 bis 1). */
export function clayAt(seconds: number): { grown: number; slump: number } {
  const t = (((seconds % TURN) + TURN) % TURN) / TURN;
  const fallen = smooth((t - 0.86) / 0.1);
  return { grown: smooth(t / 0.55) * (1 - fallen), slump: smooth((t - 0.45) / 0.4) * (1 - fallen) };
}

/** Zeichenpfad der Vase zu diesem Zeitpunkt. */
export function clayPath(seconds: number): string {
  const { grown, slump } = clayAt(seconds);
  const points = VASE.map(([height, half], index) => {
    const [low, wide] = LUMP[index] ?? [0, 0];
    const y = low + (height - low) * grown;
    const r = wide + (half - wide) * grown;
    // Je höher, desto stärker eiert es. Oben hängt die Vase dazu nach rechts.
    const wobble = Math.sin(seconds * 9 - y * 0.05) * (0.8 + y * 0.045) * (0.35 + slump);
    const lean = (y / 102) ** 2 * 26 * slump;
    return { x: wobble + lean, y: -y, r };
  });
  const at = (index: number, side: 1 | -1) => {
    const point = points[Math.min(points.length - 1, Math.max(0, index))] ?? { x: 0, y: 0, r: 0 };
    return [point.x + side * point.r, point.y] as const;
  };
  const fixed = (values: readonly number[]) => values.map((value) => value.toFixed(1)).join(' ');
  /** Weiche Kurve durch alle Punkte einer Seite, von unten nach oben oder zurück. */
  const edge = (side: 1 | -1) => {
    const order = points.map((_, index) => (side === -1 ? index : points.length - 1 - index));
    return order
      .slice(1)
      .map((to, step) => {
        const from = order[step] ?? 0;
        const direction = Math.sign(to - from);
        const [a, b, c, d] = [
          at(from - direction, side),
          at(from, side),
          at(to, side),
          at(to + direction, side),
        ];
        return `C${fixed([
          b[0] + (c[0] - a[0]) / 6,
          b[1] + (c[1] - a[1]) / 6,
          c[0] - (d[0] - b[0]) / 6,
          c[1] - (d[1] - b[1]) / 6,
          ...c,
        ])}`;
      })
      .join('');
  };
  return `M${fixed(at(0, -1))}${edge(-1)}L${fixed(at(points.length - 1, 1))}${edge(1)}Z`;
}
