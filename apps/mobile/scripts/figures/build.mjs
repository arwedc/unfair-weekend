/**
 * Baut aus den Zeichnungen in diesem Ordner die Pfade für die App.
 *
 *   node scripts/figures/build.mjs                     schreibt src/features/figures/figures.generated.ts
 *   node scripts/figures/build.mjs --preview out.html  zusätzlich eine Vorschau für den Browser
 *
 * Nur nötig, wenn sich eine Figur ändert. Die fertige Datei liegt im Repo.
 */
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { format, resolveConfig } from 'prettier';

import { figureColors, figureGhost } from '../../src/theme/figure-palette.ts';
import * as categories from './categories.mjs';
import * as city from './city.mjs';
import { union } from './geometry.mjs';
import * as goods from './goods.mjs';
import * as guests from './guests.mjs';
import * as hero from './hero.mjs';
import * as scenes from './scenes.mjs';

const OUTPUT = fileURLToPath(
  new URL('../../src/features/figures/figures.generated.ts', import.meta.url),
);

/** Gleichfarbige Nachbarn zu einem Pfad: weniger Ansichten auf dem Gerät. */
function merge(shapes) {
  const out = [];
  for (const { d, fill } of shapes) {
    if (!(fill in figureColors)) throw new Error(`Unbekannte Farbe: ${fill}`);
    const last = out[out.length - 1];
    if (last?.fill === fill) last.paths.push(d);
    else out.push({ fill, paths: [d] });
  }
  return out.map(({ fill, paths }) => ({ d: union(paths), fill }));
}

/** Versatz des Schattens, im Verhältnis zur Leinwand. */
const ghostOffset = (width, height) => [Math.round(width * 0.085), -Math.round(height * 0.04)];

/** Platz, den alle Flächen samt Schatten brauchen: [x, y, Breite, Höhe]. */
function boundsOf(paths, [dx, dy]) {
  const numbers = paths
    .join('')
    .match(/-?\d+(?:\.\d+)?/g)
    .map(Number);
  const xs = numbers.filter((_, i) => i % 2 === 0);
  const ys = numbers.filter((_, i) => i % 2 === 1);
  const x = Math.floor(Math.min(...xs)) - 1;
  const y = Math.floor(Math.min(...ys) + dy) - 1;
  return [x, y, Math.ceil(Math.max(...xs) + dx) + 1 - x, Math.ceil(Math.max(...ys)) + 1 - y];
}

/** Eine Zeichnung als Ebenen: `body` und bewegliche Teile, jede mit Schatten-Umriss. */
function toFigure({ width, height, plane, pivots = {}, shapes, ghost }) {
  const parts = [...new Set(shapes.map((item) => item.part))];
  const offset = ghost ?? ghostOffset(width, height);
  return {
    width,
    height,
    bounds: boundsOf([...shapes.map((item) => item.d), plane ?? ''], offset),
    ghostOffset: offset,
    ...(plane ? { plane } : {}),
    layers: parts.map((part) => {
      const own = shapes.filter((item) => item.part === part);
      return {
        part,
        ...(pivots[part] ? { pivot: pivots[part] } : {}),
        ghost: union(own.filter((item) => item.ghost).map((item) => item.d)),
        shapes: merge(own),
      };
    }),
  };
}

const drawings = Object.fromEntries(
  [hero, categories, scenes, goods, guests, city].flatMap((module) =>
    Object.entries(module)
      .filter(([, value]) => typeof value === 'function' && value.length === 0)
      .map(([name, draw]) => [name, toFigure(draw())]),
  ),
);

const source = `/**
 * Erzeugt von scripts/figures/build.mjs, nicht von Hand ändern.
 * Zeichnungen: scripts/figures/, Farben: src/theme/figure-palette.ts
 */
import type { FigureData } from './types';

export const FIGURES = ${JSON.stringify(drawings)} satisfies Record<string, FigureData>;
`;
writeFileSync(
  OUTPUT,
  await format(source, { ...(await resolveConfig(OUTPUT)), parser: 'typescript' }),
);
console.log(`${Object.keys(drawings).length} Figuren, ${Math.round(source.length / 1024)} KB`);

const previewFlag = process.argv.indexOf('--preview');
if (previewFlag > 0) {
  const only = process.argv[previewFlag + 2]?.split(',');
  const path = (d, fill, extra = '') => `<path d="${d}" fill="${fill}"${extra}/>`;
  const svg = ([name, figure]) => {
    const { width, height, plane, layers, ghostOffset: offset } = figure;
    const ghost = `<g opacity="${figureGhost.opacity}" transform="translate(${offset.join(' ')})">${layers.map((layer) => path(layer.ghost, figureGhost.color)).join('')}</g>`;
    const shapes = layers
      .flatMap((layer) => layer.shapes)
      .map((item) => path(item.d, figureColors[item.fill]))
      .join('');
    const size = Math.min(1, 380 / width) * width;
    return `<figure><svg viewBox="0 0 ${width} ${height}" width="${size}" style="overflow:visible">${plane ? path(plane, figureColors.gold) : ''}${ghost}${shapes}</svg><figcaption>${name}</figcaption></figure>`;
  };
  const items = Object.entries(drawings).filter(([name]) => !only || only.includes(name));
  writeFileSync(
    process.argv[previewFlag + 1],
    `<meta charset="utf8"><style>body{display:flex;flex-wrap:wrap;gap:44px;margin:0;padding:44px;font:600 13px sans-serif;background:#fff}figure{margin:0}</style>${items.map(svg).join('')}`,
  );
}
