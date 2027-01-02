/**
 * Die Abendszene auf der Startseite der Website (`apps/web/scripts/figures.ts`): links das
 * Wohnzimmer mit der Couch, dazwischen die Straße, rechts der Kurs mit dem freien Platz. Beide
 * Häuser sind vorne offen wie ein Puppenhaus.
 *
 * Alle Zeichnungen liegen auf derselben Leinwand (`EVENING`): x = 0 ist der linke Rand der Szene,
 * y = 0 der Boden, oben ist negativ. Von hinten nach vorn: `haeuser`, `moebel`, dann die Leute
 * (190 hoch), `decke` und `vorne`. Wer wo steht, bestimmt die Website (`lib/evening/places.ts`).
 */
import { bar, circle, createPad, limb, shape } from './parts.mjs';

export const EVENING = { width: 1216, height: 470 };

const box = (x, y, width, height) =>
  `M${x} ${y}L${x + width} ${y}L${x + width} ${y - height}L${x} ${y - height}Z`;

/** Rechteck in Gegenrichtung: stanzt ein Loch in die Fläche davor im selben Pfad. */
const hole = (x, y, width, height) =>
  `M${x} ${y}L${x} ${y - height}L${x + width} ${y - height}L${x + width} ${y}Z`;

/** Kasten mit runden Ecken oben. */
const loaf = (x, y, width, height, r) => {
  const [right, top, soft] = [x + width, y - height, r * 0.45];
  return (
    `M${x} ${y}L${x} ${top + r}C${x} ${top + soft} ${x + soft} ${top} ${x + r} ${top}` +
    `L${right - r} ${top}C${right - soft} ${top} ${right} ${top + soft} ${right} ${top + r}` +
    `L${right} ${y}Z`
  );
};

/** Ring, z. B. ein Reifen. */
const ring = (cx, cy, r, width) => {
  const round = (radius, turn) => {
    const k = radius * 0.5523;
    const [up, down] = [cy - radius * turn, cy + radius * turn];
    return (
      `M${cx - radius} ${cy}C${cx - radius} ${cy - k * turn} ${cx - k} ${up} ${cx} ${up}` +
      `C${cx + k} ${up} ${cx + radius} ${cy - k * turn} ${cx + radius} ${cy}` +
      `C${cx + radius} ${cy + k * turn} ${cx + k} ${down} ${cx} ${down}` +
      `C${cx - k} ${down} ${cx - radius} ${cy + k * turn} ${cx - radius} ${cy}Z`
    );
  };
  return round(r, 1) + round(r - width, -1);
};

const scene = (draw) => {
  const pad = createPad();
  draw(pad);
  return { ...EVENING, shapes: pad.shapes };
};

// ---------------------------------------------------------------------------
// Häuser und Straße, alles vor dem Himmel
// ---------------------------------------------------------------------------

/** Das Zuhause: Satteldach, durch das Fenster sieht man den Himmel, rechts geht es hinaus. */
function home({ add, detail }) {
  add(box(214, -330, 30, 84), 'coralDeep');
  add(box(208, -408, 42, 12), 'coral');
  add('M-120 -238L112 -420L372 -238Z', 'blue');
  detail('M112 -420L372 -238L346 -238L104 -407Z', 'blueDeep');
  detail(circle(112, -300, 25), 'white');
  detail(circle(112, -300, 18.5), 'gold');
  detail(bar([112, -318], [112, -282], 2.6), 'white');
  detail(bar([94, -300], [130, -300], 2.6), 'white');

  add(`${box(-20, 0, 356, 238)}${hole(262, -106, 54, 84)}`, 'skyLight');
  detail(box(-20, 0, 356, 11), 'white');
  add(box(336, -204, 12, 34), 'white');
  detail(box(-20, -230, 368, 8), 'white');
  detail(`${box(257, -101, 64, 94)}${hole(262, -106, 54, 84)}`, 'white');
  detail(box(286.5, -106, 5, 84), 'white');
  detail(box(262, -146, 54, 5), 'white');
}

/** Baum, Laterne und ein Rad, wie es in Münster und Köln vor jeder Tür steht. */
function street({ add, detail }) {
  add(limb('448 0, 448 -120', [7, 5]), 'basketDeep');
  add(circle(448, -168, 52, 58), 'leaf');
  detail(shape('462 -224, 492 -200, 500 -164, 486 -126, 458 -111 c, 478 -160'), 'leafDeep');

  add(bar([652, -2], [652, -196], 3.6), 'ink');
  add(bar([640, -3], [664, -3], 4), 'ink');
  add(shape('638 -200 c, 666 -200 c, 672 -232 c, 632 -232 c'), 'butter');
  add(shape('628 -232 c, 676 -232 c, 660 -248 c, 644 -248 c'), 'ink');

  add(ring(536, -30, 30, 4.4), 'ink');
  add(ring(614, -30, 30, 4.4), 'ink');
  const frame = [
    [536, -30, 556, -72],
    [556, -72, 598, -72],
    [598, -72, 574, -30],
    [574, -30, 536, -30],
    [556, -72, 574, -30],
    [614, -30, 596, -84],
  ];
  for (const [x1, y1, x2, y2] of frame) add(bar([x1, y1], [x2, y2], 2.8), 'coral');
  add(bar([594, -86], [610, -92], 2.6), 'ink');
  add(bar([554, -78], [552, -84], 2.6), 'ink');
  add(bar([542, -86], [562, -85], 4), 'ink');
  detail(circle(574, -30, 6), 'ink');
}

/** Maße der Kochschule: Außenwände, Traufe und die Stufen des Giebels wie am Prinzipalmarkt. */
const SCHOOL = { left: 768, right: 1192, eaves: 274, steps: 5, rise: 28, run: 36.5 };

/** Kochschule mit Treppengiebel. Die Tür links steht offen, das Schild beschriftet die Website. */
function school({ add, detail }) {
  const { left, right, eaves, steps, rise, run } = SCHOOL;
  let gable = `M${left} 0L${left} ${-eaves}`;
  let back = '';
  for (let step = 1; step <= steps; step++) {
    const [low, high] = [-eaves - rise * (step - 1), -eaves - rise * step];
    gable += `L${left + run * step} ${low}L${left + run * step} ${high}`;
    back = `L${right - run * step} ${high}L${right - run * step} ${low}${back}`;
  }
  add(`${gable}${back}L${right} ${-eaves}L${right} 0Z`, 'coral');
  // Helle Abdeckungen auf den Stufen
  for (let step = 0; step <= steps; step++) {
    const y = -eaves - rise * step;
    const [from, to] = [left + run * step, right - run * step];
    if (step === steps) add(box(from - 4, y + 2, to - from + 8, 8), 'cream');
    else {
      add(box(from - 4, y + 2, run + 4, 8), 'cream');
      add(box(to - run, y + 2, run + 4, 8), 'cream');
    }
  }
  const middle = (left + right) / 2;
  for (const [x, y] of [
    [middle - 48, -294],
    [middle, -294],
    [middle + 48, -294],
    [middle, -352],
  ]) {
    detail(loaf(x - 14, y, 28, 40, 14), 'coralDeep');
    detail(loaf(x - 10, y - 3, 20, 33, 10), 'butter');
  }

  detail(box(786, -231, 388, 39), 'ink');
  detail(box(786, 0, 388, 231), 'butter');
  detail(box(768, 0, 18, 206), 'butter');
  detail(box(768, 0, 406, 11), 'white');
  detail(box(768, -206, 18, 6), 'coralDeep');

  // Ausleger mit einem Topf
  add(bar([768, -262], [712, -262], 2.4), 'ink');
  add(limb('768 -236, 750 -240, 740 -262', [1.8, 1.8, 1.8], { bend: 12 }), 'ink');
  add(bar([728, -262], [728, -248], 1.6), 'ink');
  add(circle(728, -226, 23), 'ink');
  detail(circle(728, -226, 19), 'white');
  detail(box(718, -214, 20, 12), 'coral');
  detail(shape('717 -228 c, 720 -235, 728 -237, 736 -235, 739 -228 c'), 'coralDeep');
  detail(circle(728, -238, 2.4), 'coralDeep');
  detail(bar([714, -223], [718, -223], 1.6), 'coral');
  detail(bar([738, -223], [742, -223], 1.6), 'coral');
}

export const haeuser = () =>
  scene((pad) => {
    street(pad);
    home(pad);
    school(pad);
  });

// ---------------------------------------------------------------------------
// Möbel, hinter den Leuten
// ---------------------------------------------------------------------------

export const moebel = () =>
  scene(({ add, detail }) => {
    // Stehlampe
    add(bar([20, -3], [20, -186], 2.6), 'ink');
    add(bar([6, -3], [34, -3], 3), 'ink');
    add(shape('2 -182 c, 38 -182 c, 31 -218 c, 9 -218 c'), 'gold');
    detail(shape('23 -182 c, 38 -182 c, 31 -218 c, 21 -218 c'), 'goldDeep');

    // Fensterbank mit Topf
    detail(box(252, -96, 74, 6), 'white');
    detail(shape('268 -102 c, 288 -102 c, 285 -118 c, 271 -118 c'), 'coral');
    detail(limb('278 -116, 270 -136', [2.4, 5.6], { end: 'round' }), 'leafDeep');
    detail(limb('278 -116, 288 -140', [2.4, 6], { end: 'round' }), 'leaf');
    detail(limb('278 -116, 279 -146', [2.4, 5.6], { end: 'round' }), 'leafDeep');

    // Couch
    add(bar([54, -4], [54, -12], 4), 'ink');
    add(bar([232, -4], [232, -12], 4), 'ink');
    add(loaf(44, -14, 200, 92, 24), 'leafDeep');
    detail(bar([144, -60], [144, -98], 1.6), 'leaf');
    add(loaf(56, -12, 176, 46, 10), 'leaf');
    detail(bar([62, -34], [226, -34], 1.4), 'leafDeep');
    add(shape('56 -62, 66 -104, 100 -108, 108 -72, 92 -52'), 'gold');
    detail(shape('92 -52, 108 -72, 100 -108 c, 94 -82'), 'goldDeep');
    add(loaf(30, -8, 34, 70, 15), 'leaf');
    detail(circle(47, -62, 8), 'leafDeep');

    // Popcorn
    for (const [x, y, r] of [
      [84, -32, 6],
      [94, -36, 7],
      [104, -33, 6.4],
      [110, -30, 5],
      [99, -30, 6],
    ]) {
      add(circle(x, y, r), 'butter');
    }
    add(shape('78 -29 c, 115 -29 c, 110 0 c, 83 0 c'), 'white');
    detail(shape('84.5 -29 c, 91.5 -29 c, 92.5 0 c, 88 0 c'), 'coral');
    detail(shape('101.5 -29 c, 108.5 -29 c, 105 0 c, 100.5 0 c'), 'coral');

    // Stange mit Pfannen und Kellen, über dem freien Platz (985) bleibt sie leer
    detail(bar([846, -210], [1160, -210], 2.6), 'ink');
    const hang = (x, length) => detail(bar([x, -210], [x, -210 + length], 1.8), 'inkSoft');
    const pan = (x, length, r, [deep, light]) => {
      hang(x, length);
      detail(circle(x, -210 + length + r, r), deep);
      detail(circle(x, -210 + length + r, r * 0.7), light);
    };
    pan(866, 14, 14, ['clayDeep', 'clay']);
    pan(1040, 12, 13, ['steelDeep', 'steel']);
    pan(1106, 12, 15, ['clayDeep', 'clay']);
    hang(1148, 20);
    detail(shape('1139 -190 c, 1157 -190 c, 1155 -179, 1141 -179'), 'ink');
  });

// ---------------------------------------------------------------------------
// Vor den Leuten
// ---------------------------------------------------------------------------

/** Rechte Armlehne und die Kochinsel. */
export const vorne = () =>
  scene(({ add, detail }) => {
    add(loaf(224, -8, 34, 62, 15), 'leaf');
    detail(circle(241, -54, 8), 'leafDeep');

    add(box(858, 0, 316, 74), 'blue');
    for (const x of [937, 1016, 1095]) detail(bar([x, -10], [x, -62], 1.6), 'blueDeep');
    add(box(848, -72, 326, 10), 'cream');
    detail(box(848, -72, 326, 3), 'creamDeep');
    // Brett mit Tomaten und Basilikum
    add(bar([918, -85], [968, -85], 3.4), 'wood');
    add(circle(930, -96, 8.5, 8), 'coral');
    add(circle(947, -95, 7.6, 7.2), 'coral');
    detail(limb('930 -103, 935 -109', [1.6, 3], { end: 'round' }), 'leafDeep');
    add(limb('960 -90, 970 -102', [2, 5], { end: 'round' }), 'leaf');
    // Topf
    add(shape('1002 -82 c, 1050 -82 c, 1048 -114 c, 1004 -114 c'), 'coralDeep');
    add(bar([998, -115], [1054, -115], 3.4), 'coral');
    add(bar([992, -102], [1000, -102], 3), 'coralDeep');
    add(bar([1052, -102], [1060, -102], 3), 'coralDeep');
    // Ständer mit frischen Nudeln
    add(bar([1088, -82], [1088, -120], 2.6), 'wood');
    add(bar([1150, -82], [1150, -120], 2.6), 'wood');
    add(bar([1082, -120], [1156, -120], 3), 'wood');
    for (let x = 1094; x <= 1144; x += 8.4) {
      const strand = [
        [x, -122],
        [x, -90 - ((x * 7) % 9)],
      ];
      add(limb(strand, [3, 3], { start: 'round', end: 'round' }), 'gold');
    }
  });

/** Die Decke über den Beinen. Sie bleibt liegen, wenn die Figur aufsteht. */
export const decke = () =>
  scene(({ add, detail }) => {
    add(
      shape(
        '134 -70, 156 -90, 192 -96, 222 -90, 231 -66, 221 -34, 196 -26, 168 -32, 142 -25, 130 -46',
      ),
      'coral',
    );
    detail(limb('156 -86, 160 -60, 151 -29', [3.4, 3.4, 3.4], { bend: 24 }), 'coralLight');
    detail(limb('184 -92, 190 -62, 182 -30', [3.4, 3.4, 3.4], { bend: 24 }), 'coralLight');
    detail(limb('211 -89, 217 -62, 208 -32', [3.4, 3.4, 3.4], { bend: 24 }), 'coralLight');
  });

/** Die Katze wartet auf der Lehne, bis die Couch frei ist. */
export const katze = () =>
  scene(({ add, detail }) => {
    add(
      limb('224 -108, 243 -104, 244 -80, 234 -72', [4, 4, 3.6, 3], { bend: 16, end: 'round' }),
      'ink',
    );
    add(shape('180 -104, 182 -126, 200 -136, 220 -130, 230 -112, 226 -103 c, 184 -103 c'), 'ink');
    add(shape('172 -122, 170 -138, 180 -148, 194 -146, 200 -132, 192 -120, 180 -117'), 'ink');
    add(shape('171 -136 c, 170 -156 c, 182 -146 c'), 'ink');
    add(shape('186 -147 c, 198 -156 c, 198 -136 c'), 'ink');
    detail(limb('178 -119, 190 -117, 198 -124', [2.2, 2.2, 2.2], { bend: 6 }), 'gold');
  });

/** Eingerollt auf dem warmen Platz. */
export const katzeSchlaeft = () =>
  scene(({ add, detail }) => {
    add(shape('116 -58 c, 112 -76, 130 -92, 156 -94, 178 -84, 184 -58 c'), 'ink');
    add(shape('106 -62, 108 -78, 122 -84, 136 -78, 138 -64, 126 -56 c, 112 -56 c'), 'ink');
    add(shape('108 -74 c, 104 -91 c, 119 -83 c'), 'ink');
    add(shape('124 -83 c, 136 -91 c, 137 -74 c'), 'ink');
    detail(limb('182 -64, 164 -54, 138 -58', [3.6, 4, 3], { bend: 14, end: 'round' }), 'inkSoft');
  });

// ---------------------------------------------------------------------------
// Für die eigene Figur, in den Maßen der Leute aus `queue.mjs`
// ---------------------------------------------------------------------------

/** Kochschürze über dem Oberteil. */
export const schuerze = () => {
  const { add, detail, shapes } = createPad();
  add(limb('52 88, 64 112', [2.4, 2.4]), 'cream');
  add(shape('52 112 c, 81 112 c, 82 150, 88 226 c, 40 226 c, 46 150'), 'cream');
  detail(shape('72 112 c, 81 112 c, 82 150, 88 226 c, 74 226 c, 74 150'), 'creamDeep');
  detail(bar([34, 150], [80, 150], 2.6), 'creamDeep');
  return shapes;
};

/** Kochlöffel in der Hand, Griff wie bei den Waren der Kiepe. */
export const loeffel = () => {
  const { add, detail, shapes } = createPad();
  add(limb('38 132, 38 58', [4, 4]), 'wood');
  add(circle(38, 38, 14, 22), 'wood');
  detail(circle(39, 36, 8, 14), 'basketDeep');
  return shapes;
};

/** Handy mit dem Code, so hält man es an der Tür hin. */
export const handy = () => {
  const { add, detail, shapes } = createPad();
  add(shape('10 20, 16 8, 58 8, 64 20, 64 118, 58 130, 16 130, 10 118'), 'ink');
  detail(box(16, 118, 42, 96), 'gold');
  for (const [x, y] of [
    [20, 62],
    [40, 62],
    [20, 82],
  ]) {
    detail(`${box(x, y, 14, 14)}${hole(x + 3.6, y - 3.6, 6.8, 6.8)}`, 'ink');
  }
  detail(box(42, 80, 5, 5), 'ink');
  detail(box(49, 73, 5, 5), 'ink');
  detail(box(22, 98, 30, 5), 'ink');
  return shapes;
};
