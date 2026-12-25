/**
 * Lädt die Schrift Satoshi (Indian Type Foundry, Fontshare) für Überschriften und Preise,
 * damit die Website dieselbe Schrift hat wie die App (apps/mobile/scripts/fetch-fonts.mjs).
 *
 * Die ITF Free Font License erlaubt das Einbinden auf der eigenen Website von eigenen Servern,
 * verbietet aber Weitergabe, Umwandeln und Zuschneiden der Dateien. Deshalb kommt die fertige
 * WOFF2-Datei unverändert aus dem offiziellen Paket und liegt nie im Repo (gitignored).
 *
 * Schreibt immer `src/fonts/satoshi.generated.ts`. Klappt der Download nicht (z. B. offline),
 * bleibt `satoshiVariable` leer und die Website nutzt überall Inter.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { inflateRawSync } from 'node:zlib';

const fontDir = join(dirname(fileURLToPath(import.meta.url)), '..', 'src', 'fonts');
const fontFile = join(fontDir, 'satoshi', 'Satoshi-Variable.woff2');
const moduleFile = join(fontDir, 'satoshi.generated.ts');

const PACKAGE_URL = 'https://api.fontshare.com/v2/fonts/download/satoshi';
const ENTRY = '/WEB/fonts/Satoshi-Variable.woff2';

const HEADER =
  '// Automatisch erzeugt von scripts/fetch-fonts.mjs. Nicht von Hand ändern, nicht committen.\n';

const WITH_FONT = `${HEADER}import localFont from 'next/font/local';

const satoshi = localFont({
  src: './satoshi/Satoshi-Variable.woff2',
  variable: '--font-satoshi',
  weight: '300 900',
  display: 'swap',
});

export const satoshiVariable: string = satoshi.variable;
`;

const WITHOUT_FONT = `${HEADER}export const satoshiVariable: string = '';\n`;

/** Nur schreiben, wenn sich etwas ändert, sonst lädt der Dev-Server ohne Grund neu. */
function writeModule(content) {
  if (existsSync(moduleFile) && readFileSync(moduleFile, 'utf8') === content) return;
  mkdirSync(fontDir, { recursive: true });
  writeFileSync(moduleFile, content);
}

const isWoff2 = (data) => data.length > 10_000 && data.toString('latin1', 0, 4) === 'wOF2';

/** Liest eine Datei aus einem Zip (nur „gespeichert“ und „deflate“, mehr braucht es nicht). */
function readZipEntry(zip, suffix) {
  let end = zip.length - 22;
  while (end >= 0 && zip.readUInt32LE(end) !== 0x06054b50) end -= 1;
  if (end < 0) throw new Error('Paket ist kein gültiges Zip');
  const count = zip.readUInt16LE(end + 10);
  let pos = zip.readUInt32LE(end + 16);
  for (let i = 0; i < count; i += 1) {
    const method = zip.readUInt16LE(pos + 10);
    const size = zip.readUInt32LE(pos + 20);
    const nameLength = zip.readUInt16LE(pos + 28);
    const local = zip.readUInt32LE(pos + 42);
    if (zip.toString('utf8', pos + 46, pos + 46 + nameLength).endsWith(suffix)) {
      const start = local + 30 + zip.readUInt16LE(local + 26) + zip.readUInt16LE(local + 28);
      const data = zip.subarray(start, start + size);
      return method === 8 ? inflateRawSync(data) : Buffer.from(data);
    }
    pos += 46 + nameLength + zip.readUInt16LE(pos + 30) + zip.readUInt16LE(pos + 32);
  }
  throw new Error(`${suffix} fehlt im Paket`);
}

async function ensureFont() {
  if (existsSync(fontFile) && isWoff2(readFileSync(fontFile))) return;
  const response = await fetch(PACKAGE_URL, { signal: AbortSignal.timeout(20_000) });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const font = readZipEntry(Buffer.from(await response.arrayBuffer()), ENTRY);
  if (!isWoff2(font)) throw new Error('Datei ist keine WOFF2-Schrift');
  mkdirSync(dirname(fontFile), { recursive: true });
  writeFileSync(fontFile, font);
}

try {
  await ensureFont();
  writeModule(WITH_FONT);
  console.log('Satoshi bereit (src/fonts/satoshi).');
} catch (error) {
  writeModule(WITHOUT_FONT);
  console.warn(`Satoshi nicht geladen, die Website nutzt Inter: ${error.message}`);
}
