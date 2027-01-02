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
import { composeFigures } from './compose.mjs';

const OUTPUT = fileURLToPath(
  new URL('../../src/features/figures/figures.generated.ts', import.meta.url),
);

const drawings = composeFigures();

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
