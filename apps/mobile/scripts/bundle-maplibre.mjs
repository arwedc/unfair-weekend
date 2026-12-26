/**
 * Legt MapLibre GL JS als Text in die App, damit die Karten-WebView die Bibliothek nicht aus dem
 * Netz lädt: Es geht kein Aufruf an ein fremdes CDN (Datenschutzerklärung), und die Karte startet
 * auch, wenn ein CDN ausfällt. Die Version steht in der package.json.
 *
 * Schreibt `src/features/map/maplibre.generated.ts` (gitignored). Läuft nach `pnpm install` und vor
 * `start`, `typecheck`, `lint` und `test`.
 */
/* global console -- läuft in Node beim Installieren */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const target = join(root, 'src', 'features', 'map', 'maplibre.generated.ts');
const packageFile = createRequire(import.meta.url).resolve('maplibre-gl/package.json');
const dist = join(dirname(packageFile), 'dist');
const { version } = JSON.parse(readFileSync(packageFile, 'utf8'));

const js = readFileSync(join(dist, 'maplibre-gl.js'), 'utf8').replace(
  /^\/\/# sourceMappingURL.*$/m,
  '',
);
const css = readFileSync(join(dist, 'maplibre-gl.css'), 'utf8');
// Beides steht in einem <script> bzw. <style> und dürfte es nicht vorzeitig beenden.
if (/<\/script|<!--/i.test(js) || /<\/style/i.test(css)) {
  throw new Error('MapLibre lässt sich nicht in die Seite einbetten, bitte das Skript anpassen.');
}

const content =
  '// Automatisch erzeugt von scripts/bundle-maplibre.mjs. Nicht von Hand ändern, nicht committen.\n' +
  `export const MAPLIBRE_VERSION: string = ${JSON.stringify(version)};\n` +
  `export const MAPLIBRE_JS: string = ${JSON.stringify(js)};\n` +
  `export const MAPLIBRE_CSS: string = ${JSON.stringify(css)};\n`;
if (!existsSync(target) || readFileSync(target, 'utf8') !== content) writeFileSync(target, content);
console.log(`MapLibre ${version} bereit.`);
