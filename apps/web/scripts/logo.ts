/**
 * Baut alle Bilddateien mit dem Logo: `pnpm --filter @repo/web logo`.
 *
 * Symbole der Website (Browser-Tab, iPhone-Startbildschirm) und Bilder der App (App-Icon, Android,
 * Startbildschirm). Gezeichnet ist das Logo in `packages/shared/src/tokens/logo.ts`. Die Dateien
 * werden committet, das Skript läuft deshalb nur von Hand, wenn sich das Logo ändert.
 */
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { logoColors, logoMark, logoMarkSmall, type LogoMark } from '@repo/shared/tokens';

const site = fileURLToPath(new URL('../src/app', import.meta.url));
const app = fileURLToPath(new URL('../../mobile/assets/images', import.meta.url));

/** Warmes Schwarz wie in App und Website (`--color-ink`). */
const INK = '#14110f';

/** Optische Mitte: Die Kiepe ist leichter als das K, deshalb rückt das Zeichen etwas nach links. */
const CENTER = { x: 0.52, y: 0.51 };

/** Quadrat mit Kantenlänge 100, das Zeichen steht darin `width` breit. */
function svg(mark: LogoMark, width: number, content: string, { center = CENTER, back = '' } = {}) {
  const scale = width / mark.width;
  const x = (50 - mark.width * center.x * scale).toFixed(2);
  const y = (50 - mark.height * center.y * scale).toFixed(2);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">${back}<g transform="translate(${x} ${y}) scale(${scale.toFixed(5)})">${content}</g></svg>\n`;
}

/** Zeichen für goldenen Grund. */
const onGold = ({ letter, cap, basket, weave }: LogoMark) =>
  `<path fill="${logoColors.basketOnGold}" d="${basket}"/>` +
  (weave ? `<path fill="${logoColors.weave}" d="${weave}"/>` : '') +
  `<path fill="${INK}" d="${letter}${cap}"/>`;

/** Einfarbig, das Geflecht ausgespart. Android färbt es selbst ein. */
const silhouette = ({ letter, cap, basket, weave = '' }: LogoMark) =>
  `<path fill="#fff" d="${letter}${cap}"/><path fill="#fff" fill-rule="evenodd" d="${basket}${weave}"/>`;

const tile = (radius = 0) =>
  `<rect width="100" height="100" rx="${radius}" fill="${logoColors.basket}"/>`;

const png = (source: string, size: number) =>
  sharp(Buffer.from(source), { density: (72 * size) / 100 }).resize(size, size);

/** Mehrere PNG in einer ICO-Datei: Kopf, je Bild ein Eintrag von 16 Byte, dann die Bilder. */
function ico(images: readonly { size: number; data: Buffer }[]): Buffer {
  const head = Buffer.alloc(6 + images.length * 16);
  head.writeUInt16LE(1, 2);
  head.writeUInt16LE(images.length, 4);
  let offset = head.length;
  images.forEach(({ size, data }, index) => {
    const at = 6 + index * 16;
    head.writeUInt8(size, at);
    head.writeUInt8(size, at + 1);
    head.writeUInt16LE(1, at + 4);
    head.writeUInt16LE(32, at + 6);
    head.writeUInt32LE(data.length, at + 8);
    head.writeUInt32LE(offset, at + 12);
    offset += data.length;
  });
  return Buffer.concat([head, ...images.map(({ data }) => data)]);
}

/** Klein im Browser-Tab, deshalb ohne Geflecht. */
const favicon = svg(logoMarkSmall, 82, onGold(logoMarkSmall), { back: tile(24) });
/** Randlos: iPhone und Browser schneiden die Ecken selbst zu. */
const appIcon = svg(logoMark, 76, onGold(logoMark), { back: tile() });
/** Android schneidet rund zu. Sicher ist nur der Kreis mit 61 % der Bildbreite. */
const ANDROID_WIDTH = 45;
/** Füllt das Bild ganz, die Größe steht als `imageWidth` in der app.json. */
const splash = svg(logoMark, 100, onGold(logoMark), { center: { x: 0.5, y: 0.5 } });

writeFileSync(join(site, 'icon.svg'), favicon);
const tabIcons = [16, 32, 48].map(async (size) => ({
  size,
  data: await png(favicon, size).png().toBuffer(),
}));
writeFileSync(join(site, 'favicon.ico'), ico(await Promise.all(tabIcons)));

const files: [path: string, source: string, size: number, opaque?: boolean][] = [
  [join(site, 'apple-icon.png'), appIcon, 180, true],
  [join(app, 'icon.png'), appIcon, 1024, true],
  [join(app, 'android-icon-foreground.png'), svg(logoMark, ANDROID_WIDTH, onGold(logoMark)), 1024],
  [
    join(app, 'android-icon-monochrome.png'),
    svg(logoMark, ANDROID_WIDTH, silhouette(logoMark)),
    1024,
  ],
  [join(app, 'splash-icon.png'), splash, 1024],
];
await Promise.all(
  files.map(([path, source, size, opaque]) => {
    const image = png(source, size);
    // Apple lehnt App-Icons mit Transparenz ab.
    return (opaque ? image.removeAlpha() : image).png({ compressionLevel: 9 }).toFile(path);
  }),
);
console.log(`${files.length + 2} Bilder nach ${site} und ${app}`);
