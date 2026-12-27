/**
 * QR-Code für einen kurzen Link, ohne Paket: nur Bytes, Fehlerkorrektur M (15 %), Größen 1 bis 6.
 * Reicht für 106 Zeichen. Die Norm (ISO/IEC 18004) schreibt den ganzen Aufbau vor.
 */
type Grid = boolean[][];

/** Je Größe: Prüfbytes pro Block, Zahl der Blöcke, Datenbytes pro Block. */
const VERSIONS = [
  [10, 1, 16],
  [16, 1, 28],
  [26, 1, 44],
  [18, 2, 32],
  [24, 2, 43],
  [16, 4, 27],
] as const;

const MASKS: readonly ((x: number, y: number) => boolean)[] = [
  (x, y) => (x + y) % 2 === 0,
  (_, y) => y % 2 === 0,
  (x) => x % 3 === 0,
  (x, y) => (x + y) % 3 === 0,
  (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0,
  (x, y) => ((x * y) % 2) + ((x * y) % 3) === 0,
  (x, y) => (((x * y) % 2) + ((x * y) % 3)) % 2 === 0,
  (x, y) => (((x + y) % 2) + ((x * y) % 3)) % 2 === 0,
];

const bit = (value: number, index: number) => ((value >>> index) & 1) === 1;

/** Malnehmen im Zahlenraum GF(256), in dem die Prüfbytes gerechnet werden. */
function multiply(a: number, b: number): number {
  let product = 0;
  for (let index = 7; index >= 0; index--) {
    product = (product << 1) ^ ((product >>> 7) * 0x11d);
    if (bit(b, index)) product ^= a;
  }
  return product;
}

/** Prüfbytes nach Reed-Solomon: Rest beim Teilen durch das Erzeugerpolynom. */
function checkBytes(data: readonly number[], count: number): number[] {
  let generator = [1];
  let root = 1;
  for (let step = 0; step < count; step++) {
    const scaled = generator.map((value) => multiply(value, root));
    generator = [...generator, 0].map((value, index) => value ^ (scaled[index - 1] ?? 0));
    root = multiply(root, 2);
  }
  const rest = [...data, ...Array<number>(count).fill(0)];
  for (let at = 0; at < data.length; at++) {
    const factor = rest[at] ?? 0;
    generator.forEach((value, index) => {
      rest[at + index] = (rest[at + index] ?? 0) ^ multiply(value, factor);
    });
  }
  return rest.slice(data.length);
}

/** Alle Bytes in der Reihenfolge, in der sie im Code stehen: Blöcke ineinander verschränkt. */
function codewords(bytes: Uint8Array, version: (typeof VERSIONS)[number]): number[] {
  const [checks, blocks, perBlock] = version;
  // Kennung „Bytes“ (0100), Länge, Inhalt und mindestens vier Nullen am Ende.
  const digits = [0x4, bytes.length >>> 4, bytes.length & 15]
    .concat([...bytes].flatMap((byte) => [byte >>> 4, byte & 15]))
    .concat(0);
  const data = Array.from({ length: blocks * perBlock }, (_, index) =>
    index * 2 < digits.length
      ? ((digits[index * 2] ?? 0) << 4) | (digits[index * 2 + 1] ?? 0)
      : (index - digits.length / 2) % 2 === 0
        ? 0xec
        : 0x11,
  );
  const parts = Array.from({ length: blocks }, (_, index) =>
    data.slice(index * perBlock, (index + 1) * perBlock),
  );
  const interleave = (lists: number[][]) =>
    (lists[0] ?? []).flatMap((_, index) => lists.map((list) => list[index] ?? 0));
  return [...interleave(parts), ...interleave(parts.map((part) => checkBytes(part, checks)))];
}

/** Zeichnet den Code mit einer der acht Masken. */
function draw(size: number, words: readonly number[], mask: number): Grid {
  const grid: Grid = Array.from({ length: size }, () => Array<boolean>(size).fill(false));
  const fixed: Grid = Array.from({ length: size }, () => Array<boolean>(size).fill(false));
  const set = (x: number, y: number, dark: boolean) => {
    const [row, taken] = [grid[y], fixed[y]];
    if (!row || !taken || x < 0 || x >= size) return;
    row[x] = dark;
    taken[x] = true;
  };
  /** Ringe um eine Mitte, `light` nennt die hellen. */
  const rings = (cx: number, cy: number, radius: number, light: readonly number[]) => {
    for (let dy = -radius; dy <= radius; dy++)
      for (let dx = -radius; dx <= radius; dx++)
        set(cx + dx, cy + dy, !light.includes(Math.max(Math.abs(dx), Math.abs(dy))));
  };

  for (let at = 0; at < size; at++) {
    set(at, 6, at % 2 === 0);
    set(6, at, at % 2 === 0);
  }
  if (size > 21) rings(size - 7, size - 7, 2, [1]);
  rings(3, 3, 4, [2, 4]);
  rings(size - 4, 3, 4, [2, 4]);
  rings(3, size - 4, 4, [2, 4]);

  // Welche Maske gilt, steht zweimal neben den Ecken. Stufe M hat die Kennung 00.
  let rest = mask;
  for (let step = 0; step < 10; step++) rest = (rest << 1) ^ ((rest >>> 9) * 0x537);
  const format = ((mask << 10) | rest) ^ 0x5412;
  for (let index = 0; index < 15; index++) {
    const dark = bit(format, index);
    if (index < 8) {
      set(8, index < 6 ? index : index + 1, dark);
      set(size - 1 - index, 8, dark);
    } else {
      set(index === 8 ? 7 : 14 - index, 8, dark);
      set(8, size - 15 + index, dark);
    }
  }
  set(8, size - 8, true);

  // Der Inhalt läuft in Schlangenlinien von rechts unten durch alles, was noch frei ist.
  let index = 0;
  for (let right = size - 1; right >= 1; right -= right === 8 ? 3 : 2) {
    const upward = ((right + 1) & 2) === 0;
    for (let step = 0; step < size; step++) {
      const y = upward ? size - 1 - step : step;
      for (const x of [right, right - 1]) {
        const row = grid[y];
        if (!row || fixed[y]?.[x]) continue;
        row[x] = bit(words[index >>> 3] ?? 0, 7 - (index & 7)) !== MASKS[mask]?.(x, y);
        index += 1;
      }
    }
  }
  return grid;
}

/** Gleiche Nachbarn: je weniger, desto leichter findet die Kamera die einzelnen Punkte. */
function clumps(grid: Grid): number {
  let count = 0;
  grid.forEach((row, y) =>
    row.forEach((dark, x) => {
      if (dark === row[x + 1]) count += 1;
      if (dark === grid[y + 1]?.[x]) count += 1;
    }),
  );
  return count;
}

/** Dunkle Punkte des Codes, Zeile für Zeile. */
export function qrGrid(text: string): Grid {
  const bytes = new TextEncoder().encode(text);
  const at = VERSIONS.findIndex(([, blocks, perBlock]) => bytes.length + 2 <= blocks * perBlock);
  const version = VERSIONS[at];
  if (!version) throw new RangeError(`Zu lang für den QR-Code: ${bytes.length} Zeichen.`);
  const words = codewords(bytes, version);
  return MASKS.map((_, mask) => draw(21 + at * 4, words, mask)).reduce((best, grid) =>
    clumps(grid) < clumps(best) ? grid : best,
  );
}

export interface QrPicture {
  /** Punkte je Seite, ohne Rand. */
  size: number;
  /** Alle dunklen Punkte als SVG-Pfad, ein Punkt ist eine Einheit groß. */
  path: string;
}

export function qrPicture(text: string): QrPicture {
  const grid = qrGrid(text);
  const path = grid
    .flatMap((row, y) =>
      row.map((dark, x) => {
        // Nebeneinander liegende Punkte als ein Strich, sonst blitzen dazwischen helle Linien durch.
        if (!dark || row[x - 1]) return '';
        const end = row.indexOf(false, x);
        return `M${x} ${y}h${(end < 0 ? row.length : end) - x}v1H${x}z`;
      }),
    )
    .join('');
  return { size: grid.length, path };
}
