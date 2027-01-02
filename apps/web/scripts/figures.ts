/**
 * Baut die Bilder der Website aus den Figuren der App: `pnpm --filter @repo/web figures`.
 *
 * Gezeichnet wird nur in der App (`apps/mobile/scripts/figures`). Dieses Skript macht daraus
 * SVG-Dateien und die Liste `figures.generated.ts` mit den Maßen. Beides wird committet, damit die
 * Website ohne die App baut. Läuft deshalb nur von Hand, wenn sich eine Figur geändert hat.
 *
 * Auf der Website haben die Figuren ein Gesicht, in der App noch nicht.
 *
 * Mit `--from <ordner>` kommt die Quelle aus einem anderen `apps/mobile/src`.
 */
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { format, resolveConfig } from 'prettier';
import type { OfferCategory } from '@repo/shared';
import { peopleFiles, type Shape as PartShape } from './people';

/** So legt die App ihre Figuren ab (`features/figures/types.ts`). */
interface FigureData {
  width: number;
  height: number;
  bounds: readonly number[];
  ghostOffset: readonly number[];
  plane?: string;
  layers: readonly {
    part: string;
    pivot?: readonly number[];
    ghost: string;
    shapes: readonly { d: string; fill: string }[];
  }[];
}

const { values: args } = parseArgs({
  // pnpm reicht das trennende `--` weiter.
  args: process.argv.slice(2).filter((arg) => arg !== '--'),
  options: { from: { type: 'string' } },
});
const here = fileURLToPath(new URL('.', import.meta.url));
const source = resolve(args.from ?? join(here, '../../mobile/src'));
const target = join(here, '../src/components/figures');

async function load(path: string): Promise<Record<string, unknown>> {
  try {
    return (await import(pathToFileURL(join(source, path)).href)) as Record<string, unknown>;
  } catch (cause) {
    throw new Error(`Figuren der App nicht gefunden: ${join(source, path)}`, { cause });
  }
}

const { composeFigures } = (await load('../scripts/figures/compose.mjs')) as {
  composeFigures: (options: { faces: boolean }) => Record<string, FigureData>;
};
const FIGURES = composeFigures({ faces: true });
const { figureColors, figureGhost } = (await load('theme/figure-palette.ts')) as {
  figureColors: Record<string, string>;
  figureGhost: { color: string; opacity: number };
};

/** Figuren, die auf der Website vorkommen. */
const NAMES = [
  'ausguck',
  'crew',
  'gast2',
  'gast4',
  'gast5',
  'gast6',
  'griff',
  'herz',
  'hilfe',
  'jubel',
  'kabel',
  'kiepe',
  'kochen',
  'kreativ',
  'kultur',
  'lugt',
  'megafon',
  'nadel',
  'pause',
  'sonstiges',
  'sport',
  'ticket',
  'wellness',
  'zeig',
];

/** Waren aus der Kiepe und ihre Neigung auf dem Aufkleber, wie `features/map/pin-goods.ts`. */
const GOODS: Record<OfferCategory, { name: string; tilt: number }> = {
  kochen_essen: { name: 'wareKochen', tilt: 38 },
  sport_bewegung: { name: 'wareSport', tilt: 38 },
  kreativ_workshops: { name: 'wareKreativ', tilt: 38 },
  wellness_beauty: { name: 'wareWellness', tilt: 12 },
  kultur_events: { name: 'wareKultur', tilt: 38 },
  sonstiges: { name: 'wareSonstiges', tilt: 38 },
};

const capital = (word: string) => word.charAt(0).toUpperCase() + word.slice(1);
const round = (value: number) => Math.round(value * 100) / 100;
const path = (d: string) => d.replace(/\d+\.\d{3,}/g, (value) => String(round(Number(value))));

function figure(name: string): FigureData {
  const data = FIGURES[name];
  if (!data) throw new Error(`Die App hat keine Figur „${name}“.`);
  return data;
}

function color(name: string): string {
  const value = figureColors[name];
  if (!value) throw new Error(`Die Palette der App hat keine Farbe „${name}“.`);
  return value;
}

type Shape = FigureData['layers'][number]['shapes'][number];
const fills = (shapes: readonly Shape[]) =>
  shapes.map(({ d, fill }) => `<path fill="${color(fill)}" d="${path(d)}"/>`).join('');

/** Versetzter Schatten. Deckkraft auf der Gruppe, damit Überlappungen nicht dunkler werden. */
const ghost = (
  [dx = 0, dy = 0]: readonly number[],
  content: string,
  fill: string = figureGhost.color,
) =>
  `<g fill="${fill}" opacity="${figureGhost.opacity}" transform="translate(${dx} ${dy})">${content}</g>`;

function svg([x = 0, y = 0, width = 0, height = 0]: readonly number[], content: string): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x} ${y} ${width} ${height}" width="${width}" height="${height}">${content}</svg>\n`;
}

/** Eine Figur. Mit `wave` winken bewegliche Teile einmal nach dem Laden, wie in der App. */
function figureSvg(name: string, wave = false): string {
  const { bounds, ghostOffset, layers } = figure(name);
  let style = '';
  const moving = (layer: FigureData['layers'][number], content: string) => {
    if (!wave || !layer.pivot) return content;
    const [x = 0, y = 0] = layer.pivot;
    const turn = (degrees: number) =>
      `{transform:translate(${x}px,${y}px) rotate(${degrees}deg) translate(${-x}px,${-y}px)}`;
    style = `<style>.w{animation:w 1.3s .5s cubic-bezier(.45,0,.55,1)}@keyframes w{0%,to${turn(0)}17%${turn(11)}37%${turn(-7)}57%${turn(10)}77%${turn(-5)}}</style>`;
    return `<g class="w">${content}</g>`;
  };
  const shadow = layers.map((layer) => moving(layer, `<path d="${path(layer.ghost)}"/>`)).join('');
  const body = layers.map((layer) => moving(layer, fills(layer.shapes))).join('');
  return svg(bounds, `${style}${ghost(ghostOffset, shadow)}${body}`);
}

/** Ware auf goldener Scheibe mit weißem Rand, wie `GoodSticker` und die Nadeln der App. */
function goodSvg({ name, tilt }: { name: string; tilt: number }): string {
  const [grid, radius, length, edge] = [50, 17, 43, 5];
  const { bounds, ghostOffset, layers } = figure(name);
  const [x = 0, y = 0, w = 0, h = 0] = bounds;
  const [dx = 0, dy = 0] = ghostOffset;
  // Die Maße enthalten den Schatten der Figur, der Aufkleber hat keinen.
  const [width, height] = [w - Math.abs(dx), h - Math.abs(dy)];
  const center = [x - Math.min(0, dx) + width / 2, y - Math.min(0, dy) + height / 2].map(round);
  const scale = round(length / Math.hypot(width, height));
  const outline = path(layers.map((layer) => layer.ghost).join(''));
  const shapes = layers.flatMap((layer) => layer.shapes);
  return svg(
    [0, 0, grid, grid],
    `<circle cx="${grid / 2}" cy="${grid / 2}" r="${radius}" fill="${color('gold')}"/>` +
      `<g transform="translate(${grid / 2} ${grid / 2}) rotate(${tilt}) scale(${scale}) translate(${-(center[0] ?? 0)} ${-(center[1] ?? 0)})">` +
      `<path fill="#fff" stroke="#fff" stroke-width="${round(edge / scale)}" stroke-linejoin="round" d="${outline}"/>` +
      `${fills(shapes)}</g>`,
  );
}

/** Rahmen einer Fläche: links, oben, rechts, unten. Reicht, um Häuser auseinanderzuhalten. */
function extent(d: string): readonly [number, number, number, number] {
  const numbers = (d.match(/-?\d*\.?\d+/g) ?? []).map(Number);
  const xs = numbers.filter((_, index) => index % 2 === 0);
  const ys = numbers.filter((_, index) => index % 2 === 1);
  return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
}

/** Stücke aus dem Stadtplan der App: Ausschnitt und der Punkt, auf dem sie stehen. */
const CITY = {
  dom: { cut: [170, 240, 275, 360], foot: [222, 352] },
  giebel: { cut: [280, 145, 385, 218], foot: [332, 214] },
  muehle: { cut: [5, 210, 100, 322], foot: [54, 318] },
  baum: { cut: [134, 200, 166, 246], foot: [150, 243] },
} as const;

function cityPart(name: keyof typeof CITY, x: number, y: number, scale: number): string {
  const { ghostOffset, layers } = figure('stadtHaeuser');
  const { cut, foot } = CITY[name];
  const shapes = layers
    .flatMap((layer) => layer.shapes)
    .filter(({ d }) => {
      const [left, top, right, bottom] = extent(d);
      return left >= cut[0] && top >= cut[1] && right <= cut[2] && bottom <= cut[3];
    });
  if (shapes.length === 0) throw new Error(`Im Stadtplan der App fehlt „${name}“.`);
  return (
    `<g transform="translate(${x} ${y}) scale(${scale}) translate(${-foot[0]} ${-foot[1]})">` +
    `${ghost(ghostOffset, `<path d="${path(shapes.map(({ d }) => d).join(''))}"/>`)}${fills(shapes)}</g>`
  );
}

/**
 * Münster im Kleinen: Boden mit Promenade und Fluss, darauf Mühle, Giebelhäuser und Dom. Liegt auf
 * einer goldenen Fläche hinter dem Kiepenkerl. Der Rahmen ist 620 × 560, oben bleibt Himmel frei.
 */
function citySvg(): string {
  const floor = figure('stadtFlur').layers.flatMap((layer) => layer.shapes);
  return svg(
    [0, 0, 620, 560],
    `<g transform="translate(300 370) scale(1.7) translate(-136 -130)">${fills(floor)}</g>` +
      cityPart('muehle', 95, 336, 1.35) +
      cityPart('baum', 170, 314, 1.2) +
      cityPart('baum', 30, 310, 1) +
      cityPart('baum', 350, 300, 1) +
      cityPart('giebel', 430, 306, 1.35) +
      cityPart('dom', 540, 352, 1.45),
  );
}

/** Mühle, Giebel und Dom auf einem flachen Hügel. Läuft an beiden Seiten auf null aus, ohne Kante. */
function horizonSvg(): string {
  return svg(
    [0, 0, 620, 210],
    `<path fill="${color('goldDeep')}" d="M0 210C110 172 220 158 330 158S530 176 620 210Z"/>` +
      cityPart('baum', 62, 194, 1) +
      cityPart('muehle', 128, 186, 1.3) +
      cityPart('baum', 196, 174, 1.2) +
      cityPart('giebel', 402, 172, 1.25) +
      cityPart('dom', 508, 186, 1.3) +
      cityPart('baum', 582, 200, 1),
  );
}

interface Sheet {
  width: number;
  height: number;
  shapes: readonly (Shape & { ghost: boolean })[];
}

/** Zeichnungen der App, die nur die Website nutzt und die deshalb nicht in `FIGURES` stehen. */
const towers = (await import(
  pathToFileURL(join(source, '../scripts/figures/towers.mjs')).href
)) as Record<'lamberti' | 'koelnerDom' | 'skyline', () => Sheet>;
const evening = (await import(
  pathToFileURL(join(source, '../scripts/figures/evening.mjs')).href
)) as Record<'haeuser' | 'moebel' | 'vorne' | 'decke' | 'katze' | 'katzeSchlaeft', () => Sheet>;

const rooms = (await import(pathToFileURL(join(source, '../scripts/figures/rooms.mjs')).href)) as {
  RAEUME: Record<string, () => Record<string, Pick<Sheet, 'shapes'> & { shadow?: 'warm' | 'ink' }>>;
};

/** Einzelne Pfade: In einem gemeinsamen würden sich gegenläufige Flächen auslöschen. */
const outlines = (shapes: readonly { d: string; ghost: boolean }[]) =>
  shapes
    .filter((item) => item.ghost)
    .map(({ d }) => `<path d="${path(d)}"/>`)
    .join('');

/** Umrisse von Münster und Köln hinter der Schlange, nebeneinander wiederholbar. */
function skylineSvg(): string {
  const { width, height, shapes } = towers.skyline();
  return svg([0, -height, width, height], `<g fill="${color('cream')}">${outlines(shapes)}</g>`);
}

/** Ein Turm mit versetztem Schatten. Der Ursprung liegt unten in der Mitte. */
function towerSvg(name: 'lamberti' | 'koelnerDom'): string {
  const { width, height, shapes } = towers[name]();
  return svg(
    // Bei St. Lamberti ragt rechts das Kirchenschiff über den Turm hinaus.
    [-width / 2, -height, name === 'lamberti' ? width + 76 : width, height],
    `${ghost([9, -11], outlines(shapes))}${fills(shapes)}`,
  );
}

/** Ein Teil der Abendszene: das Bild und sein Platz auf der Leinwand (links, oben, Breite, Höhe). */
interface Piece {
  file: string;
  at: readonly number[];
  content: string;
}

/** Schatten vor hellen Wänden und im Dunkeln. */
const SHADOWS = { warm: figureGhost.color, ink: color('ink') };

/** Ein Teil, nur so groß wie nötig, auf Wunsch mit versetztem Schatten. */
function cropped(
  file: string,
  { shapes }: Pick<Sheet, 'shapes'>,
  shadow?: keyof typeof SHADOWS,
): Piece {
  const [dx, dy] = [9, -11];
  const frames = shapes.map(({ d }) => extent(d));
  const left = Math.floor(Math.min(...frames.map(([value]) => value)));
  const top = Math.floor(Math.min(...frames.map(([, value]) => value))) + (shadow ? dy : 0);
  const right = Math.ceil(Math.max(...frames.map(([, , value]) => value))) + (shadow ? dx : 0);
  const bottom = Math.ceil(Math.max(...frames.map(([, , , value]) => value)));
  const back = shadow ? ghost([dx, dy], outlines(shapes), SHADOWS[shadow]) : '';
  return { file, at: [left, top, right - left, bottom - top], content: back + fills(shapes) };
}

/**
 * Die Abendszene in Lagen, damit dazwischen Leute laufen und der Himmel dunkel werden kann. Der
 * Schatten der Häuser fällt auf den Himmel, deshalb gibt es ihn für den Tag und für die Nacht.
 */
function eveningPieces(): Record<string, Piece> {
  const houses = evening.haeuser();
  const furniture = evening.moebel();
  const canvas = [0, -houses.height, houses.width, houses.height];
  const shadow = outlines(houses.shapes);
  return {
    shade: { file: 'abendSchatten', at: canvas, content: ghost([9, -11], shadow) },
    shadeNight: {
      file: 'abendSchattenNacht',
      at: canvas,
      content: ghost([9, -11], shadow, color('ink')),
    },
    houses: {
      file: 'abend',
      at: canvas,
      content:
        fills(houses.shapes) +
        ghost([9, -11], outlines(furniture.shapes)) +
        fills(furniture.shapes),
    },
    front: cropped('abendVorne', evening.vorne()),
    blanket: cropped('abendDecke', evening.decke()),
    cat: cropped('abendKatze', evening.katze()),
    catAsleep: cropped('abendKatzeSchlaeft', evening.katzeSchlaeft()),
  };
}

/** Die Räume hinter der Ladentür. Was sich bewegt oder vor den Leuten steht, ist ein eigenes Teil. */
function roomPieces(): Record<string, Record<string, Piece>> {
  return Object.fromEntries(
    Object.entries(rooms.RAEUME).map(([room, draw]) => [
      room,
      Object.fromEntries(
        Object.entries(draw()).map(([part, { shapes, shadow }]) => [
          part,
          cropped(`raum${capital(room)}${capital(part)}`, { shapes }, shadow),
        ]),
      ),
    ]),
  );
}

/** Die Kiepe mit einer Ware je Kategorie, wie „Deine Kiepe“ im Profil der App (`Basket.tsx`). */
function basketSvg(): string {
  const [width, visible, scale] = [340, 90, 0.944];
  const slots = [
    [GOODS.kochen_essen, -10, 0.04],
    [GOODS.sport_bewegung, -4, 0.1],
    [GOODS.sonstiges, 3, 0.13],
    [GOODS.kreativ_workshops, -3, 0.13],
    [GOODS.kultur_events, 5, 0.1],
    [GOODS.wellness_beauty, 9, 0.04],
  ] as const;
  const layer = (name: string, withGhost = false) => {
    const { ghostOffset, layers } = figure(name);
    const shapes = layers.flatMap((item) => item.shapes);
    const outline = path(layers.map((item) => item.ghost).join(''));
    return `${withGhost ? ghost(ghostOffset, `<path d="${outline}"/>`) : ''}${fills(shapes)}`;
  };
  const goods = slots.map(([good, tilt, drop], index) => {
    const { width: w, height: h } = figure(good.name);
    const x = round(width * (0.5 + (index - (slots.length - 1) / 2) * 0.138));
    const y = round(visible * drop + h * scale);
    return `<g transform="translate(${x} ${y}) rotate(${tilt}) scale(${scale}) translate(${-w / 2} ${-h})">${layer(good.name, true)}</g>`;
  });
  const basket = (name: string) => `<g transform="translate(0 ${visible})">${layer(name)}</g>`;
  return svg([0, -18, width, 238], basket('kiepeInnen') + goods.join('') + basket('kiepeVorn'));
}

const files = new Map<string, string>();
for (const name of NAMES) files.set(name, figureSvg(name));
files.set('kiepeWinkt', figureSvg('kiepe', true));
files.set('stadt', citySvg());
files.set('horizont', horizonSvg());
files.set('silhouette', skylineSvg());
files.set('lamberti', towerSvg('lamberti'));
files.set('koelnerDom', towerSvg('koelnerDom'));
files.set('kiepeVoll', basketSvg());
const pieces = Object.entries(eveningPieces());
for (const [, { file, at, content }] of pieces) files.set(file, svg(at, content));
const scenes = Object.entries(roomPieces());
for (const [, parts] of scenes) {
  for (const { file, at, content } of Object.values(parts)) files.set(file, svg(at, content));
}
for (const good of Object.values(GOODS)) files.set(good.name, goodSvg(good));

rmSync(join(target, 'svg'), { recursive: true, force: true });
mkdirSync(join(target, 'svg'), { recursive: true });
for (const [name, content] of files) writeFileSync(join(target, 'svg', `${name}.svg`), content);

const entries = NAMES.map((name) => {
  const { width, height, bounds, plane } = figure(name);
  const extra = plane ? `, plane: '${path(plane)}'` : '';
  return `export const ${name}: FigureData = { image: ${name}Svg, size: [${width}, ${height}], bounds: [${bounds.join(', ')}]${extra} };`;
});
const pieceEntry = ([name, { file, at }]: [string, Piece]) =>
  `${name}: { image: ${file}Svg, at: [${at.join(', ')}] },`;
const listFile = join(target, 'figures.generated.ts');
/** Schreibt eine erzeugte Datei so, wie Prettier sie im Repo erwartet. */
const write = async (file: string, content: string) =>
  writeFileSync(file, await format(content, { ...(await resolveConfig(file)), filepath: file }));
const list = `// Automatisch erzeugt von scripts/figures.ts aus den Figuren der App. Nicht von Hand ändern.
import type { StaticImageData } from 'next/image';
import type { OfferCategory } from '@repo/shared';
${[...files.keys()].map((name) => `import ${name}Svg from './svg/${name}.svg';`).join('\n')}

export interface FigureData {
  image: StaticImageData;
  /** Raster für das Layout. Köpfe, Hände und Schatten ragen darüber hinaus. */
  size: readonly [number, number];
  /** Platz des Bildes in diesem Raster: links, oben, Breite, Höhe. */
  bounds: readonly [number, number, number, number];
  /** Fläche hinter der Figur, als Pfad im selben Raster. */
  plane?: string;
}

// Einzeln statt als Liste: So kommt nur in den Browser, was eine Seite wirklich zeigt.
${entries.join('\n')}

/** Der Kiepenkerl winkt einmal, sobald das Bild da ist. */
export const WAVING: StaticImageData = kiepeWinktSvg;

/** Münster im Kleinen für große goldene Flächen. */
export const CITY: StaticImageData = stadtSvg;

/** Mühle, Giebel und Dom auf einem Hügel, für niedrige goldene Flächen. */
export const HORIZON: StaticImageData = horizontSvg;

/** Umrisse von Münster und Köln, lässt sich nebeneinander wiederholen. */
export const SKYLINE: StaticImageData = silhouetteSvg;

/** Türme der Startstädte, unten bündig. */
export const TOWERS = { muenster: lambertiSvg, koeln: koelnerDomSvg } as const satisfies Record<
  string,
  StaticImageData
>;

/** Die Kiepe mit allen sechs Waren. */
export const BASKET: StaticImageData = kiepeVollSvg;

/** Ein Teil einer Szene mit seinem Platz auf der Leinwand: links, oben, Breite, Höhe. */
export interface ScenePiece {
  image: StaticImageData;
  at: readonly [number, number, number, number];
}

/** Die Abendszene in Lagen. */
export const EVENING = {
  ${pieces.map(pieceEntry).join('\n  ')}
} as const satisfies Record<string, ScenePiece>;

/** Die Räume hinter der Ladentür, jeder in Lagen. */
export const ROOMS = {
  ${scenes.map(([room, parts]) => `${room}: { ${Object.entries(parts).map(pieceEntry).join(' ')} },`).join('\n  ')}
} as const satisfies Record<string, Record<string, ScenePiece>>;

/** Ware aus der Kiepe je Kategorie. */
export const GOODS: Record<OfferCategory, StaticImageData> = {
  ${Object.entries(GOODS)
    .map(([category, { name }]) => `${category}: ${name}Svg,`)
    .join('\n  ')}
};
`;
await write(listFile, list);

const goodShapes = Object.fromEntries(
  Object.entries(GOODS).map(([category, { name }]) => [
    category,
    figure(name).layers.flatMap((layer) => layer.shapes),
  ]),
) as unknown as Record<OfferCategory, readonly PartShape[]>;
const people = await peopleFiles({ source, palette: figureColors, goods: goodShapes });
await write(join(target, 'people.generated.ts'), people.data);
await write(join(target, 'people-parts.generated.ts'), people.parts);

const size = [...files.values()].reduce((sum, content) => sum + content.length, 0);
console.log(`${files.size} Bilder nach ${target} (${Math.round(size / 1024)} kB)`);
