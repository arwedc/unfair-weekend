/**
 * Die fünf Räume hinter der Ladentür auf der Startseite der Website (`apps/web/scripts/figures.ts`).
 * In jedem ist gerade ein Abend im Gang und ein Platz frei.
 *
 * Leinwand je Raum: x = 0 bis 560 ist immer zu sehen, in breiten Häusern geht es links und rechts
 * weiter. y = 0 ist die Unterkante des Hauses, oben ist negativ, der Boden reicht bis −40. Die Leute
 * sind 230 hoch und stehen bei −16. Wer wo steht, bestimmt die Website (`components/start/visit`).
 */
import { box, loaf } from './blocks.mjs';
import { skyline } from './towers.mjs';
import { bar, circle, createPad, limb, place, shape } from './parts.mjs';

const LEFT = -140;
const WIDTH = 840;
/** So weit ragt etwas links und rechts aus dem Haus. */
const OVER = 24;

/** Ein Teil eines Raums. `shadow` ist die Farbe des versetzten Schattens, falls es einen gibt. */
const piece = (draw, shadow) => {
  const pad = createPad();
  draw(pad);
  return { shapes: pad.shapes, shadow };
};

const floor = ({ detail }, fill, edge) => {
  detail(box(LEFT, 0, WIDTH, 40), fill);
  detail(box(LEFT, -36, WIDTH, 5), edge);
};

// ---------------------------------------------------------------------------
// Töpfern
// ---------------------------------------------------------------------------

/** Vase aus einem Profil von unten nach oben: Höhe und halbe Breite. `lean` kippt sie. */
const vase = (x, y, profile, { scale = 1, lean = 0 } = {}) => {
  const side = (sign) =>
    profile.map(([height, half], index) => {
      const point = [x + (sign * half + lean * height) * scale, y - height * scale];
      return index === 0 || index === profile.length - 1 ? [...point, 'c'] : point;
    });
  return shape([...side(-1), ...side(1).reverse()]);
};
const BELLY = [
  [0, 11],
  [12, 19],
  [30, 21],
  [46, 12],
  [58, 8],
  [68, 12],
];
const BOTTLE = [
  [0, 13],
  [14, 16],
  [34, 14],
  [48, 6],
  [74, 5],
  [80, 7],
];
const BOWL = [
  [0, 10],
  [8, 18],
  [20, 25],
  [30, 27],
];

const toepfern = () => ({
  back: piece((pad) => {
    const { add, detail } = pad;
    // Fenster mit Abendlicht
    detail(loaf(30, -128, 128, 196, 64), 'white');
    detail(loaf(38, -136, 112, 180, 56), 'butter');
    detail(circle(114, -226, 27), 'gold');
    detail(
      shape('38 -136 c, 38 -176, 70 -190, 100 -170, 128 -186, 150 -172 c, 150 -136 c'),
      'leaf',
    );
    detail(box(91, -128, 6, 190), 'white');
    detail(box(38, -216, 112, 6), 'white');
    add(box(20, -122, 148, 9), 'white');

    // Regal voller schiefer Vasen
    for (const y of [-240, -338]) add(box(398, y, 300, 9), 'wood');
    add(vase(426, -249, BELLY, { lean: 0.1 }), 'clay');
    add(vase(486, -249, BOTTLE, { lean: -0.13, scale: 0.92 }), 'white');
    add(vase(540, -249, BOWL), 'blue');
    add(vase(540, -279, BOWL, { scale: 0.84, lean: 0.12 }), 'coral');
    add(vase(604, -249, BELLY, { lean: -0.12 }), 'leafDeep');
    add(vase(442, -347, BOWL, { scale: 1.1 }), 'gold');
    add(vase(508, -347, BELLY, { lean: 0.16, scale: 1.05 }), 'blueDeep');
    add(vase(572, -347, BOTTLE, { lean: -0.08 }), 'coral');
    add(vase(630, -347, BELLY, { lean: 0.1 }), 'white');

    floor(pad, 'cream', 'creamDeep');

    // Tisch mit einer bemalten Vase
    add(bar([152, -18], [158, -92], 4), 'wood');
    add(bar([216, -18], [210, -92], 4), 'wood');
    add(box(140, -90, 88, 9), 'wood');
    add(vase(190, -99, BELLY, { scale: 1.06, lean: -0.1 }), 'white');
    detail(limb('168 -131, 180 -124, 191 -133, 204 -126', [3, 3, 3, 3], { bend: 6 }), 'coral');

    // Töpferscheibe, der Ton darauf kommt von der Website (`lib/visit/clay.ts`)
    add(bar([332, -14], [392, -14], 5), 'ink');
    add(shape('338 -14 c, 386 -14 c, 380 -92 c, 344 -92 c'), 'ink');
    detail(box(340, -48, 44, 8), 'inkSoft');
    add(shape('298 -116 c, 426 -116 c, 416 -90, 394 -86 c, 330 -86 c, 308 -90'), 'white');
    detail(shape('380 -116 c, 426 -116 c, 416 -90, 394 -86 c, 368 -86 c, 378 -98'), 'creamDeep');
    add(box(322, -114, 80, 7), 'inkSoft');
  }, 'warm'),
});

// ---------------------------------------------------------------------------
// Bouldern
// ---------------------------------------------------------------------------

/** Griff an der Wand, `turn` dreht ihn. */
const hold = (x, y, scale, rotate = 0) =>
  place(shape('-15 2, -10 -10, 4 -11, 15 -3, 11 9, -4 12'), { x, y, scale, rotate });

const bouldern = () => ({
  back: piece((pad) => {
    const { add, detail } = pad;
    // Rückwand aus großen Flächen
    detail('M-140 -36L-140 -420L16 -300L88 -36Z', 'leafDeep');

    // Matten
    detail(box(LEFT, 0, WIDTH, 40), 'blue');
    detail(box(LEFT, -34, WIDTH, 6), 'blueLight');
    for (const x of [60, 330, 600]) detail(box(x, 0, 4, 40), 'blueDeep');

    // Der Block mit dem Überhang
    add('M416 -38L352 -168L318 -320L352 -332L700 -332L700 -38Z', 'cream');
    detail('M352 -168L318 -320L352 -332L460 -206L416 -38Z', 'creamDeep');
    detail('M460 -206L700 -332L700 -180L560 -38Z', 'creamDeep');

    add(hold(357, -150, 1.05, 70), 'blue');
    add(hold(338, -220, 1, 60), 'gold');
    add(hold(324, -280, 1.15, 80), 'coral');
    add(hold(346, -329, 1.5, -8), 'coral');
    add(hold(396, -254, 0.8, 20), 'leaf');
    add(hold(392, -104, 1.1, 40), 'coral');
    add(hold(436, -286, 1, -20), 'blue');
    add(hold(470, -150, 1.2, 10), 'gold');
    add(hold(520, -236, 1.3, 30), 'coral');
    add(hold(566, -130, 1, 80), 'leaf');
    add(hold(604, -276, 1.1, 10), 'blue');
    add(hold(508, -82, 0.9, 0), 'blue');
    add(hold(640, -200, 1, 40), 'gold');
  }, 'warm'),
  /** Dicke Matte unter dem Überhang. */
  mat: piece(({ add, detail }) => {
    add(loaf(190, -22, 244, 32, 9), 'gold');
    detail(box(190, -22, 244, 9), 'goldDeep');
  }),
});

// ---------------------------------------------------------------------------
// Tapas
// ---------------------------------------------------------------------------

const bottle = (x, y, height = 62) => {
  const [shoulder, neck] = [y - height * 0.56, y - height * 0.7];
  return shape(
    `${x - 9} ${y} c, ${x - 9} ${shoulder}, ${x - 3.6} ${neck}, ${x - 3.6} ${y - height} c, ` +
      `${x + 3.6} ${y - height} c, ${x + 3.6} ${neck}, ${x + 9} ${shoulder}, ${x + 9} ${y} c`,
  );
};

const tapas = () => ({
  back: piece((pad) => {
    const { add, detail } = pad;
    // Bogen mit Flaschen
    detail(loaf(376, -36, 330, 320, 120), 'coralDeep');
    for (const y of [-246, -318]) add(box(396, y, 320, 8), 'basketDeep');
    const colors = ['leafDeep', 'ink', 'gold', 'leaf', 'cream', 'blueDeep', 'leafDeep', 'gold'];
    colors.forEach((fill, index) => {
      const x = 416 + index * 34;
      add(bottle(x, -254, 50 + ((index * 5) % 3) * 4), colors[(index + 3) % colors.length]);
      if (index > 1) add(bottle(x - 6, -326, 48 + ((index * 7) % 3) * 4), fill);
    });
    // Fenster in die Nacht
    detail(loaf(18, -118, 150, 190, 75), 'coralDeep');
    detail(loaf(28, -128, 130, 170, 65), 'blueDeep');
    for (const [x, y, r] of [
      [54, -250, 3],
      [92, -278, 2.4],
      [134, -248, 2.6],
      [112, -222, 2],
    ]) {
      detail(circle(x, y, r), 'butter');
    }
    detail(
      'M28 -138L28 -176L44 -176L44 -196L58 -214L72 -196L72 -168L96 -168L96 -188L120 -188L120 -160L158 -160L158 -138Z',
      'ink',
    );
    detail(box(50, -182, 7, 9), 'butter');
    detail(box(102, -172, 7, 9), 'butter');
    floor(pad, 'clayDeep', 'clay');
  }, 'warm'),
  /** Langer Tisch mit allem darauf. Ragt links und rechts aus dem Haus. */
  table: piece(({ add, detail }) => {
    const [left, width] = [-OVER, 560 + 2 * OVER];
    add(box(left + 6, -14, width - 12, 92), 'cream');
    for (let x = 44; x < 560; x += 104) {
      detail(
        shape(
          `${x} -14 c, ${x + 6} -60, ${x + 2} -106 c, ${x + 9} -106 c, ${x + 14} -60, ${x + 13} -14 c`,
        ),
        'creamDeep',
      );
    }
    add(box(left, -104, width, 12), 'white');
    // Oliven
    add(shape('-4 -138 c, 42 -138 c, 36 -116 c, 2 -116 c'), 'blue');
    for (const [x, y] of [
      [6, -141],
      [16, -144],
      [26, -142],
      [34, -140],
      [20, -138],
    ]) {
      add(circle(x, y, 5.4), 'leaf');
    }
    // Tortilla
    add(bar([84, -119], [150, -119], 4), 'blueLight');
    add(shape('90 -123 c, 90 -142, 144 -142, 144 -123 c'), 'gold');
    detail('M110 -123L116 -138L128 -138L124 -123Z', 'butter');
    // Garnelen in der Tonschale
    add(shape('192 -136 c, 250 -136 c, 242 -116 c, 200 -116 c'), 'clayDeep');
    for (const [x, rotate] of [
      [206, -10],
      [220, 12],
      [235, -4],
    ]) {
      const shrimp = limb('-8 2, -5 -9, 6 -9, 7 1', [3.4, 4.6, 4, 2], {
        bend: 8,
        start: 'round',
        end: 'round',
      });
      add(place(shrimp, { x, y: -138, rotate }), 'coralLight');
    }
    // Brot mit Tomate
    add(bar([308, -119], [372, -119], 4), 'wood');
    for (const x of [320, 340, 360]) {
      add(loaf(x - 11, -122, 22, 12, 6), 'bread');
      add(circle(x, -134, 7.4, 4), 'coral');
    }
    // Krug
    add(limb('448 -152, 462 -148, 460 -128, 448 -126', [3, 3, 3, 3], { bend: 10 }), 'white');
    add(
      shape(
        '416 -116 c, 412 -136, 422 -150, 419 -164 c, 451 -164 c, 447 -150, 457 -136, 453 -116 c',
      ),
      'white',
    );
    detail(shape('414 -130 c, 455 -130 c, 454 -138 c, 415 -138 c'), 'blue');
    // Kerze
    add(shape('534 -116 c, 558 -116 c, 555 -130 c, 537 -130 c'), 'goldDeep');
    add(box(541, -128, 10, 26), 'white');
    add(shape('546 -176, 552 -164, 546 -156, 540 -164'), 'gold');
  }),
});

// ---------------------------------------------------------------------------
// Konzert
// ---------------------------------------------------------------------------

const konzert = () => ({
  back: piece((pad) => {
    const { add, detail } = pad;
    detail(circle(478, -222, 122), 'coral');
    // Boxen
    add(loaf(582, -92, 96, 186, 6), 'ink');
    detail(circle(630, -228, 29), 'inkSoft');
    detail(circle(630, -228, 11), 'ink');
    detail(circle(630, -148, 38), 'inkSoft');
    detail(circle(630, -148, 15), 'ink');
    // Bühne
    detail(box(LEFT, 0, WIDTH, 40), 'inkSoft');
    add(box(384, 0, 320, 92), 'ink');
    detail(box(376, -86, 330, 9), 'gold');
    for (let x = 404; x < 700; x += 44) detail(box(x, -14, 26, 54), 'inkSoft');
    // Mikrofon
    add(bar([408, -95], [444, -95], 3), 'steel');
    add(bar([426, -96], [426, -262], 2.4), 'steel');
    add(bar([426, -262], [443, -274], 2.2), 'steel');
    add(circle(446, -277, 7), 'steelDeep');
  }, 'ink'),
  /** Die Leute davor, nur als Umriss. */
  crowd: piece(({ add }) => {
    for (const [x, y, r] of [
      [2, -50, 29],
      [92, -62, 31],
      [184, -46, 27],
    ]) {
      add(circle(x, y, r, r * 1.14), 'ink');
      add(
        shape(
          `${x - 54} 0 c, ${x - 44} ${y + 27}, ${x - 15} ${y + 20}, ${x} ${y + 19}, ${x + 15} ${y + 20}, ${x + 44} ${y + 27}, ${x + 54} 0 c`,
        ),
        'ink',
      );
    }
  }),
});

// ---------------------------------------------------------------------------
// Paddeln
// ---------------------------------------------------------------------------

/** So lang ist eine Welle. Das Wasser läuft genau um dieses Stück weiter und fängt wieder an. */
const WAVE = 96;

/** Wasser mit Wellenkante, auf beiden Seiten eine Welle länger als die Leinwand. */
const water = (y, size) => {
  const [from, to] = [LEFT - WAVE, LEFT + WIDTH + WAVE];
  let d = `M${from} 0L${from} ${y}`;
  for (let x = from; x < to; x += WAVE) {
    const k = WAVE * 0.18;
    const half = x + WAVE / 2;
    d += `C${x + k} ${y} ${half - k} ${y - size} ${half} ${y - size}`;
    d += `C${half + k} ${y - size} ${x + WAVE - k} ${y} ${x + WAVE} ${y}`;
  }
  return `${d}L${to} 0Z`;
};

const paddeln = () => ({
  /** Münster und Köln am Ufer, lässt sich nebeneinander wiederholen. */
  skyline: piece(({ detail }) => {
    for (const { d, ghost } of skyline().shapes) {
      if (ghost) detail(place(d, { scale: 0.62 }), 'gold');
    }
  }),
  /** Ufer mit Bäumen, so breit wie die Leinwand und ebenfalls wiederholbar. */
  bank: piece(({ add, detail }) => {
    for (const [x, r, fill] of [
      [110, 32, 'leaf'],
      [152, 25, 'leafDeep'],
      [430, 27, 'leafDeep'],
      [684, 34, 'leaf'],
      [640, 24, 'leafDeep'],
    ]) {
      const y = -42 - r * 0.9;
      add(bar([x, -28], [x, y], 4), 'basketDeep');
      add(circle(x, y, r, r * 1.1), fill);
    }
    detail(
      shape(`0 0 c, 0 -30 c, 130 -40, 300 -24, 480 -38, 660 -26, ${WIDTH} -30 c, ${WIDTH} 0 c`),
      'leaf',
    );
  }, 'warm'),
  canoe: piece(({ add, detail }) => {
    add(
      shape(
        '64 -124 c, 86 -104, 170 -96, 314 -96, 458 -96, 552 -104, 584 -128 c, 574 -70, 532 -34, 470 -34 c, 170 -34 c, 110 -34, 72 -66',
      ),
      'coral',
    );
    detail(
      shape('76 -82, 160 -70, 314 -68, 470 -70, 571 -84, 540 -48, 470 -34 c, 170 -34 c, 100 -46'),
      'coralDeep',
    );
    add(
      limb('64 -124, 118 -102, 314 -96, 510 -102, 584 -128', [4, 4, 4, 4, 4], {
        bend: 70,
        start: 'round',
        end: 'round',
      }),
      'butter',
    );
  }),
  waves: piece(({ detail }) => detail(water(-54, 9), 'blue')),
  ripples: piece(({ detail }) => detail(water(-20, 7), 'blueDeep')),
  duck: piece(({ add, detail }) => {
    add(shape('10 66, 22 60, 34 64, 46 62, 62 54 c, 62 76, 48 92, 28 92, 13 82'), 'gold');
    add(circle(27, 42, 17, 16), 'gold');
    detail(shape('30 72, 44 70, 54 66 c, 50 80, 36 82'), 'goldDeep');
    add(shape('12 40 c, -2 44, 2 50, 14 51 c'), 'coral');
    detail(circle(23, 38, 2.6), 'ink');
  }),
  paddle: piece(({ add, detail }) => {
    add(bar([0, -96], [0, 62], 4.6), 'wood');
    add(bar([-11, -98], [11, -98], 5), 'basketDeep');
    add(shape('-9 54 c, 9 54 c, 16 84, 13 112, 0 118, -13 112, -16 84'), 'gold');
    detail(shape('2 54 c, 9 54 c, 16 84, 13 112, 0 118, 5 86'), 'goldDeep');
  }),
});

/** Reihenfolge wie auf dem Klingelschild. */
export const RAEUME = {
  pottery: toepfern,
  bouldering: bouldern,
  tapas,
  concert: konzert,
  paddling: paddeln,
};

// ---------------------------------------------------------------------------
// Was die Leute halten oder tragen, in den Maßen aus `queue.mjs`
// ---------------------------------------------------------------------------

const worn = (draw) => () => {
  const { shapes, ...pad } = createPad();
  draw(pad);
  return shapes;
};

/** Weinglas. Der Griff sitzt wie bei den Waren der Kiepe. */
export const glas = worn(({ add, detail }) => {
  add(bar([37, 80], [37, 136], 4), 'white');
  add(shape('14 34 c, 60 34 c, 60 64, 50 84, 37 86, 24 84, 14 64'), 'white');
  detail(shape('17 52 c, 57 52 c, 56 68, 48 80, 37 81, 26 80, 18 68'), 'coralDeep');
  add(bar([22, 137], [52, 137], 4), 'white');
});

/** Gitarre vor dem Bauch, der Hals zeigt nach vorn. */
export const gitarre = worn(({ add, detail }) => {
  add(bar([70, 142], [138, 96], 5), 'basketDeep');
  add(bar([134, 99], [150, 88], 7.5), 'ink');
  add(
    shape('20 150, 28 128, 50 132, 62 120, 82 128, 82 152, 66 160, 60 182, 34 188, 18 172'),
    'gold',
  );
  detail(circle(56, 152, 9), 'ink');
  detail(bar([32, 168], [44, 178], 3), 'ink');
});
