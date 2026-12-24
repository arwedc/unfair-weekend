/** Die Hauptfigur: ein moderner Kiepenkerl. Er trägt keine Waren, sondern Erlebnisse. */
import { bar, circle, createPad, lerpPoint, limb, shape, SKIN, toPoints } from './parts.mjs';

/** Geflochtener Korb zwischen vier Eckpunkten (oben links, oben rechts, unten links, unten rechts). */
export function weave(pad, [topLeft, topRight, bottomLeft, bottomRight], { rows, columns, size }) {
  for (let row = 0; row < rows; row++) {
    const v = 0.2 + row * (0.7 / rows) * 1.18;
    const left = lerpPoint(topLeft, bottomLeft, v);
    const right = lerpPoint(topRight, bottomRight, v);
    for (let column = 0; column < columns; column++) {
      const from = (column + (row % 2 ? 0.56 : 0.1)) / columns;
      const to = from + 0.45 / columns;
      if (to > 0.98) continue;
      pad.detail(bar(lerpPoint(left, right, from), lerpPoint(left, right, to), size), 'basketDeep');
    }
  }
}

/** Läuft nach rechts und winkt. Der Arm ist ein eigenes Teil (`arm`). */
export function kiepe() {
  const pad = createPad();
  const { add, detail } = pad;
  const skin = SKIN.tan;

  pad.group('arm', () => {
    pad.hand('wave', 331, 60, 16, skin);
    add(limb('322 86, 331 58', [9.5, 8]), skin[0]);
    add(
      limb('232 146, 286 152, 324 80', [18, 15, 11.5], { bend: 30, start: 'round' }),
      'coralDeep',
    );
  });

  // Hinteres Bein
  add(limb('136 352, 112 374', [9, 8]), skin[1]);
  pad.shoe(106, 382, 50, { color: 'blue', sole: 'white' });
  add(limb('196 236, 188 320, 126 362', [27, 19, 13], { bend: 34 }), 'inkSoft');

  // Was in der Kiepe steckt: Baguette, Yogamatte, Pinsel
  add(limb('140 140, 104 26', [11, 10], { end: 'round' }), 'bread');
  for (const t of [0.42, 0.6, 0.78, 0.93]) {
    const [x, y] = lerpPoint([140, 140], [104, 26], t);
    detail(bar([x - 7, y + 1], [x + 6, y - 6], 1.6), 'breadDeep');
  }
  add(limb('160 140, 152 44', [17, 17]), 'sky');
  add(circle(152, 44, 17, 7, -5), 'skyDeep');
  detail(circle(153, 44, 8, 3.2, -5), 'sky');
  add(limb('182 146, 195 72', [3.6, 3.6]), 'ink');
  add(limb('193 84, 195.4 70', [6, 6.5]), 'goldDeep');
  add(shape('188 71 c, 187 56, 198 34 c, 207 57, 202 73 c'), 'blue');

  // Kiepe
  add(shape('84 122 c, 204 138 c, 196 244 c, 186 256, 136 250, 124 240 c'), 'basket');
  weave(pad, toPoints('84 122, 204 138, 124 240, 196 252'), { rows: 5, columns: 4, size: 4.2 });
  add(bar([80, 122], [207, 139], 7.5), 'basketLight');

  // Vorderes Bein
  add(limb('262 366, 262 390', [9, 8.5]), skin[0]);
  pad.shoe(262, 398, -10, { color: 'blue', sole: 'white' });
  add(limb('204 232, 262 302, 262 374', [30, 21, 14.5], { bend: 34 }), 'ink');

  // Jacke
  add(
    shape('198 120, 226 112 c, 240 116, 254 142, 248 196, 262 264 c, 158 258 c, 172 192, 172 144'),
    'coral',
  );
  detail(shape('236 114 c, 254 142, 248 196, 262 264 c, 234 262 c, 232 190'), 'coralDeep');
  detail(limb('208 116, 232 156, 206 230', [5, 5, 5], { bend: 34 }), 'basketDeep');

  // Kopf mit Kappe und Halstuch
  pad.neck([222, 122], [231, 84], 11.4, skin);
  add(shape('206 114 c, 224 105, 247 112 c, 240 127, 222 129'), 'cream');
  add(shape('236 121 c, 253 129, 257 149 c, 240 140'), 'creamDeep');
  pad.head(239, 74, { skin, hair: 'cap', accent: 'ink' });

  // Naher Arm am Gurt
  add(
    limb('204 142, 194 208, 238 180', [20, 17, 12.5], { bend: 26, start: 'round' }),
    'coralLight',
  );
  pad.hand('fist', 240, 178, 58, skin, { scale: 1.12 });

  return { width: 420, height: 420, pivots: { arm: [238, 146] }, shapes: pad.shapes };
}
