/**
 * Die Räume hinter der Ladentür auf der Startseite, in der Reihenfolge der Klingeln. Maße in
 * Einheiten der Zeichnung (`apps/mobile/scripts/figures/rooms.mjs`): x von 0 bis 560, y über dem
 * Boden.
 */
export const ROOMS = ['pottery', 'bouldering', 'tapas', 'concert', 'paddling'] as const;
export type RoomName = (typeof ROOMS)[number];

/** So breit ist ein Raum, in der Mitte ist seine Tür. */
export const ROOM_WIDTH = 560;
/** So groß sind die Leute in den Räumen. */
export const PERSON_HEIGHT = 230;
/** So hoch über der Unterkante stehen sie, der Boden reicht ein Stück nach hinten. */
export const FEET = 16;

/**
 * Der freie Platz in jedem Raum: Dort steht, sitzt oder hängt gleich die eigene Figur. Auf den Platz
 * springt sie aus der Höhe `hop` darüber, beim Essen über den gedeckten Tisch.
 */
export const SPOTS: Record<RoomName, { x: number; y: number; hop: number }> = {
  pottery: { x: 262, y: FEET, hop: 60 },
  bouldering: { x: 272, y: 96, hop: 24 },
  tapas: { x: 280, y: FEET, hop: 170 },
  concert: { x: 304, y: FEET, hop: 80 },
  paddling: { x: 372, y: -36, hop: 170 },
};

/** Hängt jemand weit oben, zeigt die Tür von draußen so viel weniger vom Boden. */
export const LIFTED: Partial<Record<RoomName, number>> = { bouldering: 52 };

/** Ausgedachte Angebote, damit klar wird, worum es geht. Daneben steht immer „Beispiel“. */
export const EXAMPLES: Record<
  RoomName,
  { time: string; dealPriceCents: number; originalPriceCents: number }
> = {
  pottery: { time: '18:00', dealPriceCents: 2900, originalPriceCents: 4500 },
  bouldering: { time: '17:30', dealPriceCents: 900, originalPriceCents: 1500 },
  tapas: { time: '19:30', dealPriceCents: 2400, originalPriceCents: 3800 },
  concert: { time: '20:30', dealPriceCents: 1200, originalPriceCents: 2000 },
  paddling: { time: '17:00', dealPriceCents: 1500, originalPriceCents: 2500 },
};

/** Steht beim Laden der Seite offen. */
export const FIRST_ROOM: RoomName = 'tapas';

/** Wer als Nächstes die Tür aufmacht, reihum. */
export function nextRoom(room: RoomName): RoomName {
  return ROOMS[(ROOMS.indexOf(room) + 1) % ROOMS.length] ?? FIRST_ROOM;
}
