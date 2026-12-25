/**
 * Baukasten der Figuren: Farben (Namen aus `src/theme/figure-palette.ts`), Hände, Schuhe,
 * Köpfe und Frisuren. Alle Köpfe schauen nach rechts und haben bewusst kein Gesicht.
 */
import { circle, limb, place, shape } from './geometry.mjs';

/** Hauttöne als [Fläche, Schatten]. */
export const SKIN = {
  light: ['skinLight', 'skinLightDeep'],
  tan: ['skinTan', 'skinTanDeep'],
  brown: ['skinBrown', 'skinBrownDeep'],
  dark: ['skinDark', 'skinDarkDeep'],
};

/** Hände: Ursprung am Handgelenk, Finger zeigen nach oben. */
const HANDS = {
  wave: 'M-7 6C-10 -4 -12 -10 -11 -16L-17 -25C-19 -29 -13 -32 -10 -28L-5 -20L-7 -35C-7 -40 -1 -41 0 -36L2 -21L6 -36C7 -40 13 -39 12 -34L9 -18L16 -25C19 -28 23 -24 20 -20L10 -6C8 -2 8 3 7 7Z',
  fist: 'M-8 4C-10 -4 -10 -12 -4 -15C3 -19 12 -15 13 -8C14 -1 10 5 6 7Z',
  flat: 'M-7 5C-9 -4 -9 -12 -6 -20L-4 -33C-3 -37 2 -37 2 -33L3 -30C5 -33 9 -31 8 -27L7 -15L13 -20C16 -22 19 -18 17 -15L9 -3C7 1 7 4 6 6Z',
  point:
    'M-10 9C-13 -1 -14 -10 -12.5 -18L-11 -47C-10.5 -53 -0.5 -53 -0.5 -47L0.5 -27C4 -32 11 -30 11.5 -24C16 -25.5 20 -20 18 -15C22 -12 21 -6 17 -4C16 1 13 6 10 10Z',
  pinch:
    'M-7 5C-9 -5 -8 -14 -2 -21L3 -30C5 -33 9 -31 8 -27L5 -19L11 -26C14 -29 18 -26 15 -22L8 -9C7 -3 7 2 6 6Z',
};

const SHOE = 'M-10 -13L10 -13C11 -6 16 -3 27 0C31 1.5 33 4 33 7L-11 7C-13 0 -12 -7 -10 -13Z';
const SHOE_SOLE = 'M-11 6L33 6C33.5 9 33 12 31 13L-10 13C-12 11 -12 8 -11 6Z';

const cluster = (...circles) => circles.map((args) => circle(...args)).join('');

/**
 * Frisuren und Kopfbedeckungen um den Kopfmittelpunkt. Farben: `hair`, `accent`,
 * `accentDeep` und `skinDeep` werden beim Zeichnen ersetzt.
 */
const HAIR = {
  cap: {
    front: [
      [shape('-31 -12, -13 -22, -7 -16, -10 -6, -20 -2, -23 10, -31 14, -36 0'), 'hair'],
      [
        shape('-37 -14, -33 -38, -7 -50, 17 -42, 24 -26, 47 -18 c, 23 -14, -7 -16, -27 -8'),
        'accent',
      ],
    ],
  },
  short: {
    front: [
      [
        shape(
          '-31 2, -34 -20, -20 -38, 4 -42, 22 -34, 26 -20 c, 8 -18, -6 -20, -12 -8 c, -20 -6, -22 8, -28 10',
        ),
        'hair',
      ],
    ],
  },
  bun: {
    back: [[circle(-26, -42, 15, 14), 'hair']],
    front: [
      [
        shape('-30 6, -34 -16, -22 -36, 0 -40, 18 -32, 22 -18 c, 2 -20, -10 -10, -20 -6, -24 8'),
        'hair',
      ],
    ],
  },
  curly: {
    back: [
      [cluster([-20, -30, 15], [-2, -40, 15], [15, -34, 13], [-33, -15, 14], [-34, 3, 12]), 'hair'],
    ],
    front: [[cluster([-14, -26, 13], [4, -30, 13], [18, -25, 9], [-26, -10, 11]), 'hair']],
  },
  long: {
    back: [
      [
        shape('-28 -20, -6 -40, 18 -34, 24 -18, 6 -10, -8 10, -10 40, -16 62 c, -44 58 c, -40 20'),
        'hair',
      ],
    ],
    front: [
      [
        shape(
          '-32 10, -34 -16, -20 -36, 2 -41, 20 -32, 24 -16 c, 6 -20, -8 -14, -14 2, -20 24, -32 30',
        ),
        'hair',
      ],
    ],
  },
  /** Handtuch um den Kopf. */
  towel: {
    back: [[shape('-30 0, -34 -24, -18 -34 c, -10 -8 c, -20 6'), 'skinDeep']],
    front: [
      [shape('-29 -6, -36 -30, -24 -58, 0 -70, 22 -58, 30 -32, 22 -12, -2 -22, -20 -4'), 'accent'],
      [shape('24 -14 c, 30 -34, 16 -50, -6 -46, -24 -24, -26 -5 c, -14 -14, 2 -22'), 'accentDeep'],
      [shape('-2 -62, 10 -78, 22 -72, 18 -56, 6 -50'), 'accent'],
    ],
  },
  hat: {
    front: [
      [shape('-30 2, -33 -14, -22 -24 c, -8 -22 c, -14 -6, -22 8'), 'hair'],
      [shape('-28 -20 c, -25 -44, -8 -54, 10 -48, 20 -50, 24 -22 c'), 'accent'],
      [shape('-46 -16, -26 -23, 26 -23, 42 -17, 26 -14, -26 -13'), 'accent'],
      [shape('-27 -29 c, 23 -29 c, 24 -22 c, -28 -22 c'), 'accentDeep'],
    ],
  },
  hijab: {
    back: [
      [
        shape('-34 4, -30 -30, -4 -44, 20 -36, 30 -10, 26 22, 10 44, 22 62 c, -46 60 c, -40 30'),
        'accent',
      ],
    ],
    front: [
      [
        shape(
          '-16 24, -22 -10, -8 -32, 12 -30, 24 -20, 22 -32, 2 -45, -20 -41, -35 -16, -32 16, -12 42, 14 36, 4 34, -8 32',
        ),
        'accentDeep',
      ],
    ],
  },
  headband: {
    back: [[cluster([-28, -30, 13], [-36, -16, 10]), 'hair']],
    front: [
      [shape('-30 4, -33 -18, -20 -37, 4 -41, 20 -33, 25 -18 c, 2 -20, -12 -10, -22 6'), 'hair'],
      [shape('-33 -14 c, -31 -23 c, 2 -31, 25 -24 c, 25 -16 c, 0 -21'), 'accent'],
    ],
  },
  beard: {
    front: [
      [
        shape(
          '-31 2, -33 -20, -18 -37, 6 -41, 24 -32, 25 -18 c, 4 -20, -10 -14, -14 2, -12 12, 0 17, 12 13, 21 12, 18 26, 5 38, -12 30, -24 12',
        ),
        'hair',
      ],
    ],
  },
};

const HEAD = shape('-22 -14, -5 -30, 16 -22, 21 -2, 16 18, 2 28, -13 18');
const EAR = circle(-17, 2, 6, 8, -8);
const EAR_INNER = circle(-16.4, 2.5, 2.8, 4.2, -8);

/**
 * Zeichenblock: sammelt Flächen von hinten nach vorn.
 * `ghost: false` lässt eine Fläche beim versetzten Schatten weg (kleine Details).
 */
export function createPad() {
  const shapes = [];
  let part = 'body';

  const add = (d, fill, { ghost = true } = {}) => {
    shapes.push({ d, fill, ghost, part });
  };

  return {
    shapes,
    add,
    /** Details ohne eigenen Schatten. */
    detail: (d, fill) => add(d, fill, { ghost: false }),
    /** Bewegliches Teil (z. B. der winkende Arm), wird als eigene Ebene ausgegeben. */
    group: (name, draw) => {
      part = name;
      draw();
      part = 'body';
    },
    shoe: (x, y, rotate, { scale = 1.05, flip = false, color = 'coral', sole = 'white' } = {}) => {
      add(place(SHOE, { x, y, rotate, scale, flip }), color);
      add(place(SHOE_SOLE, { x, y, rotate, scale, flip }), sole);
    },
    hand: (kind, x, y, rotate, skin, { scale = 1.1, flip = false } = {}) =>
      add(place(HANDS[kind], { x, y, rotate, scale, flip }), skin[0]),
    neck: (from, to, width, skin) => add(limb([from, to], [width * 1.08, width]), skin[1]),
    head: (
      x,
      y,
      {
        scale = 1,
        rotate = 0,
        flip = false,
        skin = SKIN.tan,
        hair = 'short',
        hairColor = 'ink',
        accent = 'coral',
        accentDeep = 'coralDeep',
        ear = true,
      } = {},
    ) => {
      const at = (d) => place(d, { x, y, scale, rotate, flip });
      const color = (name) =>
        ({ hair: hairColor, accent, accentDeep, skinDeep: skin[1] })[name] ?? name;
      HAIR[hair].back?.forEach(([d, fill]) => add(at(d), color(fill)));
      add(at(HEAD), skin[0]);
      if (ear) {
        add(at(EAR), skin[0]);
        add(at(EAR_INNER), skin[1], { ghost: false });
      }
      HAIR[hair].front?.forEach(([d, fill]) => add(at(d), color(fill)));
    },
  };
}

/** Ein langes rundes Stück, z. B. Stiel, Kante oder Faden. */
export const bar = (from, to, width) =>
  limb([from, to], [width, width], { start: 'round', end: 'round' });

export { circle, limb, place, shape };
export { lerpPoint, toPoints } from './geometry.mjs';
