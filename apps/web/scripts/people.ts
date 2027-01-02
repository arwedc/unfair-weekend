/**
 * Baut die Leute in der Schlange (Startseite) aus den Zeichnungen der App. Teil von `figures.ts`,
 * läuft also mit `pnpm --filter @repo/web figures`.
 *
 * Anders als die Figuren sind die Leute keine fertigen Bilder: Kopf, Arme, Beine und Farben kommen
 * erst auf der Seite zusammen (`components/start/person.tsx`). Deshalb landen hier die Einzelteile.
 */
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import type { OfferCategory } from '@repo/shared';

export interface Shape {
  d: string;
  fill: string;
}

/** Was `apps/mobile/scripts/figures/queue.mjs` liefert. */
interface QueueDrawings {
  SLOTS: readonly string[];
  PERSON: {
    width: number;
    height: number;
    pivots: Record<string, readonly number[]>;
    held: string;
    packed: readonly string[];
  };
  HEADS: readonly (readonly Shape[])[];
  /** Je Stimmung, für Köpfe mit Bart eigens. */
  FACES: Record<string, readonly Shape[]>;
  FACES_BEARD: Record<string, readonly Shape[]>;
  TOPS: readonly (readonly Shape[])[];
  LEGS: readonly { front: readonly Shape[]; back: readonly Shape[] }[];
  ARM_BACK: readonly Shape[];
  ARM_WAVING: readonly Shape[];
  ARMS: readonly (readonly Shape[])[];
  ARM_HOLDING: readonly Shape[];
  BASKET: { back: readonly Shape[]; strap: readonly Shape[] };
}

/** Was sie in den Szenen anziehen oder in der Hand halten, aus `evening.mjs` und `rooms.mjs`. */
type EveningDrawings = Record<'schuerze' | 'loeffel' | 'handy', () => readonly Shape[]>;
type RoomDrawings = Record<'glas' | 'gitarre', () => readonly Shape[]>;

const capital = (word: string) => word.charAt(0).toUpperCase() + word.slice(1);

/** Die Leute sind auf der Seite halb so groß wie gezeichnet, eine Nachkommastelle reicht. */
const coarse = (d: string) =>
  d.replace(/-?\d+\.\d+/g, (value) => String(Math.round(Number(value) * 10) / 10));

/** Liefert die zwei Dateien `people.generated.ts` (Maße, Farben) und `people-parts.generated.ts`. */
export async function peopleFiles({
  source,
  palette,
  goods,
}: {
  /** Ordner `apps/mobile/src`. */
  source: string;
  palette: Record<string, string>;
  goods: Record<OfferCategory, readonly Shape[]>;
}): Promise<{ data: string; parts: string }> {
  const queue = (await import(
    pathToFileURL(join(source, '../scripts/figures/queue.mjs')).href
  )) as QueueDrawings;
  const evening = (await import(
    pathToFileURL(join(source, '../scripts/figures/evening.mjs')).href
  )) as EveningDrawings;
  const rooms = (await import(
    pathToFileURL(join(source, '../scripts/figures/rooms.mjs')).href
  )) as RoomDrawings;

  const numbered = (name: string, list: readonly (readonly Shape[])[]) =>
    list.map((shapes, index) => [`${name}${index}`, shapes] as const);
  const named = (name: string, parts: Record<string, readonly Shape[]>) =>
    Object.entries(parts).map(([key, shapes]) => [`${name}${capital(key)}`, shapes] as const);
  const parts: readonly (readonly [name: string, shapes: readonly Shape[]])[] = [
    ...numbered('head', queue.HEADS),
    ...named('face', queue.FACES),
    ...named('beardFace', queue.FACES_BEARD),
    ...numbered('top', queue.TOPS),
    ...numbered(
      'leg',
      queue.LEGS.map(({ front }) => front),
    ),
    ...numbered(
      'legBack',
      queue.LEGS.map(({ back }) => back),
    ),
    ...numbered('arm', queue.ARMS),
    ['armHolding', queue.ARM_HOLDING],
    ['armBack', queue.ARM_BACK],
    ['armWaving', queue.ARM_WAVING],
    ['basket', queue.BASKET.back],
    ['basketStrap', queue.BASKET.strap],
    ['apron', evening.schuerze()],
    ['phone', evening.handy()],
    ['spoon', evening.loeffel()],
    ['glass', rooms.glas()],
    ['guitar', rooms.gitarre()],
    ...Object.entries(goods),
  ];

  const known = new Set([...queue.SLOTS, ...Object.keys(palette)]);
  const list = parts.map(([name, shapes]) => {
    const items = shapes.map(({ d, fill }) => {
      if (!known.has(fill)) throw new Error(`Unbekannte Farbe „${fill}“ in „${name}“.`);
      return `['${fill}', '${coarse(d)}']`;
    });
    return `${name}: [${items.join(', ')}],`;
  });

  const note =
    '// Automatisch erzeugt von scripts/figures.ts aus den Zeichnungen der App. Nicht von Hand ändern.';
  return {
    data: `${note}

/** Leinwand einer Person, Drehpunkte der Gelenke und die Plätze für Waren. */
export const PERSON = ${JSON.stringify(queue.PERSON)} as const;

/** Farben, die \`lib/queue/look.ts\` je Person einsetzt. */
export const SLOTS = ${JSON.stringify(queue.SLOTS)} as const;

/** Farben der Figuren, nur für Zeichnungen. */
export const PALETTE = ${JSON.stringify(palette)} as const;
`,
    parts: `${note}
import 'server-only';

/** Je Teil die Flächen von hinten nach vorn: Farbe (\`SLOTS\` oder \`PALETTE\`) und Pfad. */
export const PARTS = {
  ${list.join('\n  ')}
} as const satisfies Record<string, readonly (readonly [fill: string, d: string])[]>;
`,
  };
}
