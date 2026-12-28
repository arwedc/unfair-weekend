/**
 * Orte, Uhrzeit und Licht der Abendszene auf der Startseite. Alle Maße in Einheiten der Zeichnung
 * (`apps/mobile/scripts/figures/evening.mjs`): x vom linken Rand der Szene, y über dem Boden.
 */
export const SCENE_WIDTH = 1216;
/** So groß sind die Leute in der Szene. */
export const PERSON_HEIGHT = 190;

/** Die vier Momente: wo die Figur dann ist und wie spät es ist, in Minuten seit Mitternacht. */
export const MOMENTS = [
  { x: 152, minute: 17 * 60 + 42 },
  { x: 300, minute: 17 * 60 + 43 },
  { x: 742, minute: 18 * 60 + 55 },
  { x: 985, minute: 19 * 60 },
] as const;

export type Moment = 0 | 1 | 2 | 3;

export const [COUCH, UP, DOOR, SPOT] = MOMENTS.map(({ x }) => x) as [
  number,
  number,
  number,
  number,
];

const clamp = (value: number, min = 0, max = 1) => Math.min(max, Math.max(min, value));
/** Weicher Übergang von 0 nach 1. */
export const smooth = (value: number): number => {
  const t = clamp(value);
  return t * t * (3 - 2 * t);
};

/** Unterwegs springt die Uhr in Schritten, sonst käme die Fallblatt-Tafel nicht hinterher. */
const CLOCK_STEP = 4;

/** Uhrzeit an der Stelle `x`, in Minuten seit Mitternacht. */
export function minuteAt(x: number): number {
  const [couch, up, door, spot] = MOMENTS;
  if (x < up.x) return couch.minute;
  if (x < door.x) {
    const passed = ((x - up.x) / (door.x - up.x)) * (door.minute - up.minute);
    return up.minute + Math.floor(passed / CLOCK_STEP) * CLOCK_STEP;
  }
  const passed = clamp((x - door.x) / (spot.x - door.x)) * (spot.minute - door.minute);
  return door.minute + Math.floor(passed);
}

/** `1062` wird zu `17:42`. */
export const formatMinute = (minute: number): string =>
  `${String(Math.floor(minute / 60)).padStart(2, '0')}:${String(minute % 60).padStart(2, '0')}`;

/** Deckkraft der Lagen, die es dunkel werden lassen. Dazwischen liegt kurz ein roter Himmel. */
export interface Light {
  /** 0 ist Nachmittag, 1 ist Nacht. */
  dusk: number;
  red: number;
  night: number;
}

export function lightAt(x: number): Light {
  const dusk = clamp((x - UP - 20) / (DOOR - UP));
  return { dusk, red: smooth(dusk / 0.45), night: smooth((dusk - 0.3) / 0.55) };
}
