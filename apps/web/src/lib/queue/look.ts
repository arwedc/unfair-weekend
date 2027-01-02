import { PALETTE, type SLOTS } from '@/components/figures/people.generated';

/**
 * Aussehen einer Person in der Schlange als kurzer Code, z. B. `2031502`. Je Stelle ein Zeichen aus
 * 0–9 und a–z, gespeichert in `waitlist_entries.figure`.
 *
 * Jeder Code ergibt eine gültige Person: Zu große Werte fangen vorn wieder an, fehlende Stellen
 * zählen als 0. Listen deshalb nur hinten erweitern, sonst sehen alle plötzlich anders aus.
 */
type Color = keyof typeof PALETTE;

const SKINS = [
  ['skinLight', 'skinLightDeep'],
  ['skinTan', 'skinTanDeep'],
  ['skinBrown', 'skinBrownDeep'],
  ['skinDark', 'skinDarkDeep'],
] as const satisfies readonly (readonly [Color, Color])[];

const HAIR_COLORS = [
  'ink',
  'hairBrown',
  'goldDeep',
  'coralDeep',
  'hairGrey',
] as const satisfies readonly Color[];

interface Outfit {
  top: readonly [main: Color, deep: Color, light: Color];
  /** Hut, Tuch und Tasche. */
  accent: readonly [Color, Color];
}

const OUTFITS = [
  { top: ['coral', 'coralDeep', 'coralLight'], accent: ['blue', 'blueDeep'] },
  { top: ['blue', 'blueDeep', 'blueLight'], accent: ['gold', 'goldDeep'] },
  { top: ['gold', 'goldDeep', 'butter'], accent: ['coral', 'coralDeep'] },
  { top: ['sky', 'skyDeep', 'skyLight'], accent: ['coral', 'coralDeep'] },
  { top: ['cream', 'creamDeep', 'creamDeep'], accent: ['leaf', 'leafDeep'] },
  { top: ['leafDeep', 'leafDeep', 'leaf'], accent: ['gold', 'goldDeep'] },
  { top: ['inkMid', 'ink', 'inkSoft'], accent: ['sky', 'skyDeep'] },
] as const satisfies readonly Outfit[];

/** Hose als [vorderes Bein, hinteres Bein, Schuhe]. */
const LEGS = [
  ['ink', 'inkSoft', 'coral'],
  ['blueDeep', 'blue', 'gold'],
  ['creamDeep', 'cream', 'ink'],
  ['clayDeep', 'clay', 'blue'],
] as const satisfies readonly (readonly [Color, Color, Color])[];

/** Reihenfolge der Stellen im Code. Haltung, Oberteil und Kopf zählen wie in `queue.mjs`. */
const DIGITS = {
  pose: 5,
  top: 3,
  head: 9,
  skin: SKINS.length,
  hair: HAIR_COLORS.length,
  outfit: OUTFITS.length,
  legs: LEGS.length,
} as const;

export type Look = Record<keyof typeof DIGITS, number>;

const KEYS = Object.keys(DIGITS) as (keyof Look)[];
/** Oberteil mit nackten Beinen: das Kleid. */
const DRESS = 2;

export function decodeLook(code: string): Look {
  return Object.fromEntries(
    KEYS.map((key, index) => {
      const value = Number.parseInt(code[index] ?? '0', 36);
      return [key, (Number.isNaN(value) ? 0 : value) % DIGITS[key]];
    }),
  ) as Look;
}

export function encodeLook(look: Look): string {
  return KEYS.map((key) => look[key].toString(36)).join('');
}

/** Ton in Ton sieht auf kleiner Fläche aus wie ein Overall. */
const SAME_TONE: readonly (readonly [outfit: number, legs: number])[] = [
  [0, 3],
  [1, 1],
  [4, 2],
  [6, 0],
];

const isDull = (look: Look): boolean =>
  look.top !== DRESS &&
  SAME_TONE.some(([outfit, legs]) => look.outfit === outfit && look.legs === legs);

/** Eine zufällige Person. Mit `previous` sieht sie auf jeden Fall anders aus. */
export function randomLook(previous?: string, random: () => number = Math.random): string {
  for (let attempt = 0; attempt < 20; attempt++) {
    const look = Object.fromEntries(
      KEYS.map((key) => [key, Math.floor(random() * DIGITS[key])]),
    ) as Look;
    const before = previous ? decodeLook(previous) : null;
    const similar = before && (look.head === before.head || look.outfit === before.outfit);
    if (!isDull(look) && !similar) return encodeLook(look);
  }
  return encodeLook({ pose: 0, top: 0, head: 0, skin: 0, hair: 0, outfit: 0, legs: 0 });
}

/** Dieselbe Person mit leeren Händen: ohne Beutel, Handy oder Kaffee. */
export const handsFree = (code: string): string => `0${code.slice(1)}`;

type PartName = `${'head' | 'top' | 'leg' | 'legBack' | 'arm'}${number}`;

/** Welche Teile aus `people-parts.generated.ts` zusammengehören. */
export function lookParts(
  look: Look,
): Record<'head' | 'top' | 'leg' | 'legBack' | 'arm', PartName> {
  const legs = look.top === DRESS ? 1 : 0;
  return {
    head: `head${look.head}`,
    top: `top${look.top}`,
    leg: `leg${legs}`,
    legBack: `legBack${legs}`,
    arm: `arm${look.pose}`,
  };
}

const pick = <Item>(list: readonly Item[], index: number): Item =>
  list[index % list.length] as Item;

/** Farben einer Person. Die Zeichnungen lesen sie als CSS-Variablen `--q-…`. */
export function lookColors(look: Look): Record<(typeof SLOTS)[number], string> {
  const [skin, skinDeep] = pick(SKINS, look.skin);
  const { top, accent } = pick<Outfit>(OUTFITS, look.outfit);
  const [leg, legDeep, shoe] = pick(LEGS, look.legs);
  return {
    skin: PALETTE[skin],
    skinDeep: PALETTE[skinDeep],
    hair: PALETTE[pick(HAIR_COLORS, look.hair)],
    accent: PALETTE[accent[0]],
    accentDeep: PALETTE[accent[1]],
    top: PALETTE[top[0]],
    topDeep: PALETTE[top[1]],
    topLight: PALETTE[top[2]],
    leg: PALETTE[leg],
    legDeep: PALETTE[legDeep],
    shoe: PALETTE[shoe],
  };
}
