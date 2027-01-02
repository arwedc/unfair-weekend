/**
 * Setzt alle Zeichnungen in diesem Ordner zu fertigen Figuren zusammen. Die App bekommt sie ohne
 * Gesicht (`build.mjs`), die Website mit (`apps/web/scripts/figures.ts`).
 */
import { figureColors } from '../../src/theme/figure-palette.ts';
import * as categories from './categories.mjs';
import * as city from './city.mjs';
import { union } from './geometry.mjs';
import * as goods from './goods.mjs';
import * as guests from './guests.mjs';
import * as hero from './hero.mjs';
import * as scenes from './scenes.mjs';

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

/** Alle Figuren nach Namen, mit `faces` samt Gesichtern. */
export function composeFigures({ faces = false } = {}) {
  return Object.fromEntries(
    [hero, categories, scenes, goods, guests, city].flatMap((module) =>
      Object.entries(module)
        .filter(([, value]) => typeof value === 'function' && value.length === 0)
        .map(([name, draw]) => {
          const drawing = draw();
          const shapes = drawing.shapes.filter((item) => faces || !item.face);
          return [name, toFigure({ ...drawing, shapes })];
        }),
    ),
  );
}
