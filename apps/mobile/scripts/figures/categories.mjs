/** Sechs Kategorien als Halbfiguren auf dem goldenen Bogen. */
import { bar, circle, createPad, limb, place, shape, SKIN, toPoints } from './parts.mjs';

/** Fläche hinter der Figur: links gerade, rechts ein großer Bogen. */
const PLANE = 'M8 98C8 89 13 84 22 84C112 84 232 104 232 250L8 250Z';

/** Leinwand aller Kategorie-Figuren. Köpfe und Requisiten dürfen oben herausragen. */
const CANVAS = { width: 240, height: 250, plane: PLANE };

/** Kochen: Topf vorn, Prise Salz von oben */
export function kochen() {
  const pad = createPad();
  const { add, detail } = pad;
  const skin = SKIN.tan;
  // Dutt-Kopf
  pad.neck([112, 122], [116, 84], 12, skin);
  // hinterer Arm mit Prise Salz hoch
  pad.hand('pinch', 200, 78, 158, skin, { scale: 1.2 });
  add(limb('184 66, 192 60, 201 82', [9.5, 10.5, 8.5], { bend: 12 }), skin[0]);
  add(limb('136 134, 164 146, 186 62', [19, 16.5, 12.5], { bend: 24 }), 'coralDeep');
  for (const [x, y, r] of [
    [209, 122, 3],
    [201, 132, 2.6],
    [212, 140, 2.6],
    [205, 150, 3],
    [197, 160, 2.4],
    [208, 166, 2.8],
    [201, 178, 2.6],
    [210, 186, 2.4],
  ])
    detail(circle(x, y, r), 'white');
  // Rumpf + Schürze
  add(shape('88 118, 112 108 c, 134 116, 152 140, 154 250 c, 64 250 c, 68 142'), 'coral');
  add(shape('90 142 c, 138 142 c, 148 176, 150 250 c, 72 250 c, 78 176'), 'cream');
  add(limb('92 144, 98 114', [3.4, 3.4]), 'cream');
  add(limb('136 144, 130 114', [3.4, 3.4]), 'cream');
  pad.head(118, 62, { scale: 1.24, skin, hair: 'bun' });
  // vorderer Arm rührt
  add(limb('82 140, 54 188, 96 196', [19, 16, 12], { bend: 24, start: 'round' }), 'coralLight');
  add(bar([132, 226], [98, 150], 4.2), 'wood');
  pad.hand('fist', 98, 196, 66, skin, { scale: 1.2 });
  // Topf
  add(bar([58, 214], [206, 214], 6), 'blueDeep');
  add(shape('70 214 c, 194 214 c, 190 250 c, 74 250 c'), 'blue');
  return { ...CANVAS, shapes: pad.shapes };
}

/** Sport: Schläger hoch, Ball kommt */
export function sport() {
  const pad = createPad();
  const { add, detail } = pad;
  const skin = SKIN.dark;
  // Schläger
  add(limb('186 84, 200 58', [4.5, 4.5]), 'ink');
  add(place(circle(0, 0, 22, 27), { x: 211, y: 32, rotate: 26 }), 'coral');
  add(place(circle(0, 0, 16, 21), { x: 211, y: 32, rotate: 26 }), 'coralLight');
  const holes = toPoints('-6 -10, 4 -10, -9 0, 0 0, 9 0, -5 10, 5 10')
    .map(([x, y]) => circle(x, y, 2))
    .join('');
  detail(place(holes, { x: 211, y: 32, rotate: 26 }), 'coralDeep');
  pad.hand('fist', 184, 94, 26, skin, { scale: 1.2 });
  add(limb('160 136, 184 92', [11, 8.5]), skin[0]);
  add(limb('126 134, 152 148, 168 122', [18, 16, 13], { bend: 16 }), 'skyDeep');
  pad.neck([104, 124], [110, 86], 12, skin);
  add(
    shape('80 118, 104 110 c, 126 116, 144 140, 138 190, 146 250 c, 58 250 c, 64 188, 60 140'),
    'sky',
  );
  add(shape('112 113 c, 126 116, 144 140, 138 190, 146 250 c, 120 250 c, 112 190'), 'skyDeep');
  pad.head(114, 64, { scale: 1.24, skin, hair: 'headband', accent: 'coral' });
  // naher Arm balanciert
  add(limb('62 176, 34 210, 18 188', [12, 10.5, 8], { bend: 14 }), skin[0]);
  pad.hand('flat', 18, 192, -34, skin, { scale: 1.1 });
  add(limb('78 138, 56 184', [20, 16], { start: 'round' }), 'skyLight');
  add(circle(166, 22, 11), 'gold');
  detail(
    limb('160 13, 165 21, 160 31', [1.5, 1.5, 1.5], { bend: 8, start: 'round', end: 'round' }),
    'white',
  );
  return { ...CANVAS, shapes: pad.shapes };
}

/** Kreativ: Vase an der Drehscheibe */
export function kreativ() {
  const pad = createPad();
  const { add } = pad;
  const skin = SKIN.light;
  // Ferner Arm, hinter dem Rumpf
  add(limb('126 142, 184 140, 204 176', [15, 14, 11], { bend: 24, start: 'round' }), 'blueDeep');
  pad.hand('flat', 205, 178, 196, skin, { scale: 1.15 });
  pad.neck([100, 126], [108, 88], 12, skin);
  add(shape('72 122, 98 112 c, 122 118, 140 142, 140 250 c, 44 250 c, 50 146'), 'blue');
  add(shape('74 150 c, 124 146 c, 134 250 c, 62 250 c'), 'ink');
  add(limb('78 152, 84 118', [3.4, 3.4]), 'ink');
  add(limb('122 148, 114 116', [3.4, 3.4]), 'ink');
  pad.head(114, 66, { scale: 1.24, rotate: 10, skin, hair: 'curly', hairColor: 'hairBrown' });
  // Vase
  add(
    shape(
      '158 142 c, 186 142 c, 182 156, 200 184, 196 212, 184 224 c, 160 224 c, 148 212, 144 184, 162 156',
    ),
    'clay',
  );
  add(
    shape(
      '176 142 c, 186 142 c, 182 156, 200 184, 196 212, 184 224 c, 172 224 c, 184 190, 172 156',
    ),
    'clayDeep',
  );
  add(circle(172, 142, 14, 4), 'clayDeep');
  add(bar([112, 230], [232, 230], 6.5), 'cream');
  add(shape('142 236 c, 202 236 c, 208 250 c, 136 250 c'), 'creamDeep');
  // naher Arm
  add(limb('68 146, 72 206, 130 196', [19, 16, 11.5], { bend: 26, start: 'round' }), 'blueLight');
  pad.hand('flat', 132, 196, 62, skin, { scale: 1.2 });
  return { ...CANVAS, shapes: pad.shapes };
}

/** Wellness: Wanne mit Schaum */
export function wellness() {
  const pad = createPad();
  const { add, detail } = pad;
  const skin = SKIN.brown;
  pad.neck([112, 140], [108, 98], 13, skin);
  add(shape('82 136, 108 128 c, 136 136, 156 160, 158 214 c, 60 214 c, 62 160'), skin[0]);
  pad.head(108, 76, {
    scale: 1.26,
    rotate: -14,
    skin,
    hair: 'towel',
    accent: 'coral',
    accentDeep: 'coralDeep',
  });
  // Schaum
  for (const [x, y, r] of [
    [52, 196, 17],
    [78, 190, 20],
    [104, 196, 17],
    [128, 188, 20],
    [156, 194, 18],
    [182, 188, 21],
    [204, 198, 15],
  ])
    add(circle(x, y, r), 'white');
  detail(circle(196, 150, 7), 'white');
  detail(circle(210, 132, 4.5), 'white');
  detail(circle(186, 128, 3.4), 'white');
  // Wanne
  add(shape('30 204 c, 222 204 c, 214 250 c, 38 250 c'), 'sky');
  add(shape('160 204 c, 222 204 c, 214 250 c, 166 250 c'), 'skyDeep');
  add(bar([24, 203], [228, 203], 7.5), 'skyLight');
  // Arm lässig über den Rand
  add(limb('74 158, 44 188, 40 226', [14, 12, 8.5], { bend: 20, start: 'round' }), skin[0]);
  pad.hand('flat', 40, 226, 176, skin, { scale: 1.12 });
  return { ...CANVAS, shapes: pad.shapes };
}

/** Kultur: Trompete */
export function kultur() {
  const pad = createPad();
  const { add } = pad;
  const skin = SKIN.tan;
  pad.neck([92, 128], [92, 92], 12, skin);
  add(shape('66 124, 92 114 c, 116 122, 132 146, 130 250 c, 38 250 c, 44 150'), 'ink');
  add(shape('84 118 c, 102 117 c, 98 250 c, 84 250 c'), 'white');
  pad.head(98, 68, {
    scale: 1.24,
    rotate: -16,
    skin,
    hair: 'hat',
    accent: 'coral',
    accentDeep: 'coralDeep',
  });
  // Trompete
  add(limb('124 74, 196 44', [4, 4]), 'goldDeep');
  add(shape('186 42 c, 212 22, 222 8 c, 238 52 c, 220 48, 192 54 c'), 'gold');
  add(place(circle(0, 0, 6, 23), { x: 230, y: 30, rotate: -20 }), 'goldDark');
  add(
    limb('142 78, 186 60, 182 72, 146 88, 142 78', [3.6, 3.6, 3.6, 3.6, 3.6], { bend: 7 }),
    'gold',
  );
  for (const t of [0, 1, 2])
    add(
      limb(
        [
          [150 + t * 10, 70 - t * 4],
          [146 + t * 10, 56 - t * 4],
        ],
        [2.8, 2.8],
        { end: 'round' },
      ),
      'goldDark',
    );
  pad.hand('fist', 170, 88, 30, skin, { scale: 1.16 });
  add(limb('120 146, 168 140, 171 86', [17, 14, 10], { bend: 22 }), 'inkMid');
  pad.hand('fist', 146, 90, 14, skin, { scale: 1.16 });
  add(limb('62 148, 100 196, 146 96', [20, 16, 11], { bend: 30, start: 'round' }), 'inkSoft');
  return { ...CANVAS, shapes: pad.shapes };
}

/** Sonstiges: jongliert Kappe, K und Kiepe aus dem Logo */
export function sonstiges() {
  const pad = createPad();
  const { add, detail } = pad;
  const skin = SKIN.dark;
  /** Kappe und K aus `packages/shared/src/tokens/logo.ts`, um ihre Mitte gelegt. */
  const cap =
    'M-218 109C-236 109 -250 101 -260 85C-278 57 -286 17 -272 -21C-250 -81 -180 -109 -98 -109C-4 -109 68 -63 90 29C164 27 230 49 276 87C286 96 280 109 266 109Z';
  const letter =
    'M-301 -370L-151 -370C-145 -370 -141 -366 -141 -360L-141 -58C-141 -48 -129 -44 -123 -52L114 -366C116 -369 119 -370 122 -370L298 -370C306 -370 311 -360 306 -354L80 -59C77 -56 77 -51 79 -48L311 355C315 362 310 370 302 370L129 370C126 370 122 368 121 365L-28 104C-32 98 -40 98 -45 103L-139 227C-140 228 -141 231 -141 233L-141 360C-141 366 -145 370 -151 370L-301 370C-307 370 -311 366 -311 360L-311 -360C-311 -366 -307 -370 -301 -370Z';
  add(place(cap, { x: 34, y: 52, scale: 0.105, rotate: -16 }), 'ink');
  add(place(letter, { x: 118, y: 2, scale: 0.072, rotate: -6 }), 'coral');
  const basket = (d) => place(d, { x: 204, y: 46, rotate: 14 });
  add(basket(shape('-20 -16 c, 20 -16 c, 13 21 c, 9 24 c, -9 24 c, -13 21 c')), 'basket');
  add(basket(bar([-22, -18], [22, -18], 5)), 'basketLight');
  for (const [from, to, y] of [
    [-12, -4, -6],
    [4, 12, -6],
    [-4, 4, 4],
    [-10, -7, 14],
    [2, 7, 14],
  ])
    detail(basket(bar([from, y], [to, y], 2.6)), 'basketDeep');
  pad.neck([114, 150], [116, 116], 12, skin);
  pad.hand('flat', 40, 116, -18, skin, { scale: 1.16 });
  add(limb('54 150, 40 114', [10, 8.5]), skin[0]);
  add(limb('88 158, 60 186, 52 140', [18, 15, 12], { bend: 18 }), 'goldDark');
  add(shape('90 144, 114 136 c, 138 144, 156 166, 156 250 c, 72 250 c, 74 168'), 'cream');
  add(shape('122 138 c, 138 144, 156 166, 156 250 c, 126 250 c'), 'creamDeep');
  pad.head(120, 94, { scale: 1.2, rotate: -18, skin, hair: 'beard' });
  pad.hand('flat', 200, 126, 18, skin, { scale: 1.16 });
  add(limb('184 158, 200 124', [10, 8.5]), skin[0]);
  add(limb('144 164, 174 194, 188 150', [19, 15.5, 12], { bend: 18, start: 'round' }), 'white');
  return { ...CANVAS, shapes: pad.shapes };
}
