/**
 * Leute in der Schlange, für die Startseite der Website (`apps/web/scripts/people.ts`). Jede Person
 * ist eine Gliederpuppe aus Einzelteilen auf derselben Leinwand. So passt jede Kombination, und
 * Kopf, Arme und Beine lassen sich bewegen.
 *
 * Statt fester Farben stehen hier Platzhalter (`SLOTS`), die Website setzt sie je Person ein. Alles
 * andere sind Namen aus `figure-palette.ts`.
 */
import { bar, circle, createPad, face, limb, place, shape, toPoints } from './parts.mjs';
import { weave } from './hero.mjs';

/** Farben, die von Person zu Person wechseln. `accent` ist für Hut, Tuch und Tasche. */
export const SLOTS = [
  'skin',
  'skinDeep',
  'skinBlush',
  'hair',
  'accent',
  'accentDeep',
  'top',
  'topDeep',
  'topLight',
  'leg',
  'legDeep',
  'shoe',
];

export const PERSON = {
  width: 120,
  height: 320,
  /** Drehpunkte der beweglichen Teile. */
  pivots: {
    head: [55, 82],
    arm: [45, 102],
    armBack: [66, 102],
    leg: [46, 172],
    legBack: [58, 172],
  },
  /** Ware in der Hand (`ARM_HOLDING`): Verschiebung, Drehung, Größe und ihr Griff. */
  held: 'translate(88 134) rotate(8) scale(.62) translate(-37 -112)',
  /** Waren in der Kiepe, höchstens sechs. Hinten stehen die ersten. */
  packed: [
    [-8, 96, -8],
    [22, 98, 8],
    [6, 92, 1],
    [-17, 99, -15],
    [30, 104, 16],
    [12, 102, 5],
  ].map(([x, y, turn]) => `translate(${x} ${y}) rotate(${turn}) scale(.56) translate(-36 -96)`),
};

const SKIN = ['skin', 'skinDeep', 'skinBlush'];
const HEAD = { x: 60, y: 48, scale: 0.86 };

function part(draw) {
  const pad = createPad();
  draw(pad);
  return pad.shapes;
}

// ---------------------------------------------------------------------------
// Köpfe
// ---------------------------------------------------------------------------
const head = (hair, rotate = 0) =>
  part((pad) => {
    pad.neck([54, 90], [57, 62], 8.6, SKIN);
    pad.head(HEAD.x, HEAD.y, {
      scale: HEAD.scale,
      rotate,
      skin: SKIN,
      hair,
      hairColor: 'hair',
      accent: 'accent',
      accentDeep: 'accentDeep',
      mood: null,
    });
  });

/** Reihenfolge = Ziffer im Code einer Figur (`apps/web/src/lib/queue/look.ts`): nur anhängen. */
export const HEADS = [
  'short',
  'bun',
  'curly',
  'long',
  'cap',
  'beard',
  'hat',
  'hijab',
  'headband',
].map((hair) => head(hair));

/** Gesichter zum Kopf, einzeln, damit dieselbe Person schauen oder lachen kann (`EYES`). */
const faces = (beard) =>
  Object.fromEntries(
    ['open', 'happy'].map((mood) => [
      mood,
      face(mood, 'skinBlush', { beard }).map(([d, fill]) => ({ d: place(d, HEAD), fill })),
    ]),
  );
export const FACES = faces(false);
/** Mit Bart sitzt der Mund darin. */
export const FACES_BEARD = faces(true);

// ---------------------------------------------------------------------------
// Oberteile
// ---------------------------------------------------------------------------
export const TOPS = [
  // Pullover
  part(({ add, detail }) => {
    add(shape('32 104, 40 90, 55 84 c, 74 90, 83 110, 80 150, 82 186 c, 30 186 c, 32 150'), 'top');
    detail(shape('66 86.6 c, 76 92, 83 110, 80 150, 82 186 c, 64 186 c, 65 140'), 'topDeep');
  }),
  // Mantel, reicht bis zum Oberschenkel
  part(({ add, detail }) => {
    add(shape('31 106, 39 90, 55 83 c, 75 90, 84 110, 82 160, 90 236 c, 22 236 c, 30 160'), 'top');
    detail(shape('64 85.6 c, 77 92, 84 110, 82 160, 90 236 c, 66 236 c, 63 150'), 'topDeep');
    detail(shape('44 87 c, 55 83 c, 66 86 c, 62 112 c'), 'accent');
    detail(circle(71, 140, 2.6), 'topLight');
    detail(circle(72, 164, 2.6), 'topLight');
  }),
  // Kleid
  part(({ add, detail }) => {
    add(shape('34 104, 41 90, 54 85 c, 72 90, 79 108, 74 146, 96 232 c, 20 232 c, 36 146'), 'top');
    detail(shape('64 87 c, 73 92, 79 108, 74 146, 96 232 c, 70 232 c, 60 150'), 'topDeep');
    detail(shape('35 143 c, 75 143 c, 77 152 c, 33 152 c'), 'accent');
  }),
];

// ---------------------------------------------------------------------------
// Beine
// ---------------------------------------------------------------------------
const leg = (color, x) =>
  part((pad) => {
    pad.add(
      limb(
        [
          [x, 288],
          [x, 304],
        ],
        [6.4, 6],
      ),
      'skinDeep',
    );
    pad.shoe(x, 312, 0, { scale: 0.78, color: 'shoe', sole: 'white' });
    pad.add(
      limb(
        [
          [x + 1, 176],
          [x + 2, 236],
          [x, 292],
        ],
        [14, 12.5, 9.5],
        { bend: 30 },
      ),
      color,
    );
  });

/** Nackte Beine unter dem Kleid. */
const bareLeg = (color, x) =>
  part((pad) => {
    pad.shoe(x, 312, 0, { scale: 0.78, color: 'shoe', sole: 'white' });
    pad.add(
      limb(
        [
          [x + 2, 190],
          [x + 2, 252],
          [x, 304],
        ],
        [11, 9.5, 6],
      ),
      color,
    );
  });

/** Je Beinkleid das vordere und das hintere Bein. */
export const LEGS = [
  { front: leg('leg', 43), back: leg('legDeep', 65) },
  { front: bareLeg('skin', 44), back: bareLeg('skinDeep', 64) },
];

// ---------------------------------------------------------------------------
// Arme: vorderer Arm je Haltung, hinterer Arm hängt
// ---------------------------------------------------------------------------
export const ARM_BACK = part((pad) => {
  pad.hand('fist', 76, 184, 172, SKIN, { scale: 0.86 });
  pad.add(limb('68 104, 78 144, 76 180', [11, 9.5, 7.5], { bend: 20, start: 'round' }), 'topDeep');
});

/** Hinterer Arm, hoch erhoben mit offener Hand. Zum Winken dreht er sich um die Schulter. */
export const ARM_WAVING = part((pad) => {
  pad.hand('wave', 104, 42, 10, SKIN, { scale: 0.92 });
  pad.add(limb('100 60, 104 40', [7, 6.4]), 'skin');
  pad.add(limb('66 104, 96 108, 102 56', [11, 9.8, 7.8], { bend: 22, start: 'round' }), 'topDeep');
});

const arm = (points, draw) =>
  part((pad) => {
    draw?.before?.(pad);
    pad.add(limb(points, [12.5, 10.5, 8], { bend: 20, start: 'round' }), 'topLight');
    draw?.after?.(pad);
  });

export const ARMS = [
  // hängt locker
  part((pad) => {
    pad.hand('fist', 42, 188, 176, SKIN, { scale: 0.86 });
    pad.add(
      limb('44 104, 36 146, 42 184', [12.5, 10.5, 8], { bend: 20, start: 'round' }),
      'topLight',
    );
  }),
  // schaut aufs Handy
  arm('44 104, 40 148, 80 130', {
    before: ({ add, detail }) => {
      add(place('M-9 -17L9 -17L9 17L-9 17Z', { x: 95, y: 116, rotate: 14 }), 'ink');
      detail(
        place('M-6.4 -13.4L6.4 -13.4L6.4 13.4L-6.4 13.4Z', { x: 95, y: 116, rotate: 14 }),
        'sky',
      );
    },
    after: (pad) => pad.hand('fist', 84, 129, 62, SKIN, { scale: 0.86 }),
  }),
  // Kaffee in der Hand
  arm('44 104, 42 150, 78 140', {
    before: ({ add, detail }) => {
      add(shape('84 104 c, 106 104 c, 103 138 c, 87 138 c'), 'cream');
      detail(shape('85 115 c, 105 115 c, 104 126 c, 86 126 c'), 'basket');
      add(shape('82 99 c, 108 99 c, 108 105 c, 82 105 c'), 'ink');
    },
    after: (pad) => pad.hand('fist', 82, 138, 66, SKIN, { scale: 0.86 }),
  }),
  // Hand in der Hüfte
  arm('44 104, 14 140, 38 164', {
    after: (pad) => pad.hand('fist', 38, 163, 118, SKIN, { scale: 0.82 }),
  }),
  // Beutel über der Schulter
  part((pad) => {
    pad.add(limb('48 88, 24 150', [2.6, 2.6]), 'accentDeep');
    pad.add(limb('52 90, 44 150', [2.6, 2.6]), 'accentDeep');
    pad.add(shape('10 148 c, 54 148 c, 57 206 c, 8 206 c'), 'accent');
    pad.detail(shape('42 148 c, 54 148 c, 57 206 c, 44 206 c'), 'accentDeep');
    pad.hand('fist', 58, 116, 24, SKIN, { scale: 0.82 });
    pad.add(
      limb('44 104, 34 148, 54 120', [12.5, 10.5, 8], { bend: 20, start: 'round' }),
      'topLight',
    );
  }),
];

/** Trägt eine Ware vor sich her, sie sitzt bei `PERSON.held`. */
export const ARM_HOLDING = arm('44 104, 44 152, 82 136', {
  after: (pad) => pad.hand('fist', 86, 134, 66, SKIN, { scale: 0.9 }),
});

/** Kiepe auf dem Rücken: für alle, die schon jemanden mitgebracht haben. */
export const BASKET = {
  back: part((pad) => {
    pad.add(shape('-24 92 c, 34 98 c, 32 172 c, 26 180, -8 176, -12 168 c'), 'basket');
    weave(pad, toPoints('-24 92, 34 98, -12 168, 30 176'), { rows: 4, columns: 3, size: 3 });
    pad.add(bar([-26, 91], [36, 98], 4.6), 'basketLight');
  }),
  strap: part((pad) => {
    pad.detail(limb('46 88, 60 116, 42 160', [3.2, 3.2, 3.2], { bend: 24 }), 'basketDeep');
  }),
};
