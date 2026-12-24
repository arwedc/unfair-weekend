/**
 * Gegenstände: was in „Deine Kiepe“ landet (je Kategorie einer), die Kiepe selbst und die
 * Abzeichen der Entdecker-Stufen. Die Waren stehen auf 72 × 132, unten 40 stecken in der Kiepe.
 */
import { bar, circle, createPad, lerpPoint, limb, place, shape, toPoints } from './parts.mjs';
import { weave } from './hero.mjs';

const GOOD = { width: 72, height: 132 };

function good(draw) {
  const pad = createPad();
  draw(pad);
  return { ...GOOD, shapes: pad.shapes };
}

export const wareKochen = () =>
  good(({ add, detail }) => {
    add(limb('40 132, 30 24', [15, 14], { end: 'round' }), 'bread');
    for (const t of [0.34, 0.54, 0.74, 0.92]) {
      const [x, y] = lerpPoint([40, 132], [30, 24], t);
      detail(bar([x - 8, y + 5], [x + 8, y - 6], 2.1), 'breadDeep');
    }
  });

export const wareSport = () =>
  good(({ add, detail }) => {
    add(limb('36 132, 36 74', [5, 5]), 'ink');
    add(shape('36 88, 14 70, 10 40, 22 16, 36 11, 50 16, 62 40, 58 70'), 'coral');
    add(shape('36 78, 20 65, 17 41, 27 23, 36 19, 45 23, 55 41, 52 65'), 'coralLight');
    const holes = toPoints('28 34, 44 34, 24 47, 36 47, 48 47, 28 60, 44 60');
    detail(holes.map(([x, y]) => circle(x, y, 2.6)).join(''), 'coralDeep');
  });

export const wareKreativ = () =>
  good(({ add, detail }) => {
    add(limb('38 132, 38 74', [5, 5]), 'inkSoft');
    add(limb('38 86, 38 62', [8.5, 10]), 'goldDeep');
    add(shape('27 63 c, 25 44, 40 6 c, 52 42, 49 63 c'), 'blue');
    detail(shape('40 6 c, 52 42, 49 63 c, 38 63 c, 42 40'), 'blueDeep');
  });

export const wareWellness = () =>
  good(({ add, detail }) => {
    add(limb('36 132, 36 92', [25, 25]), 'sky');
    add(circle(36, 92, 25, 8), 'skyDeep');
    // Badeente obenauf
    add(shape('10 66, 22 60, 34 64, 46 62, 62 54 c, 62 76, 48 92, 28 92, 13 82'), 'gold');
    add(circle(27, 42, 17, 16), 'gold');
    detail(shape('30 72, 44 70, 54 66 c, 50 80, 36 82'), 'goldDeep');
    add(shape('12 40 c, -2 44, 2 50, 14 51 c'), 'coral');
    detail(circle(23, 38, 2.6), 'ink');
  });

export const wareKultur = () =>
  good(({ add, detail }) => {
    add(limb('38 132, 36 62', [4.6, 5]), 'goldDeep');
    add(shape('30 66 c, 26 42, 8 20 c, 62 14 c, 46 40, 42 66 c'), 'gold');
    detail(shape('42 66 c, 46 40, 62 14 c, 42 17 c, 38 40, 38 66 c'), 'goldDeep');
    add(circle(35, 17, 28, 7.5, -6), 'goldDark');
    add(limb('52 132, 54 96, 38 88', [3.6, 3.6, 3.6], { bend: 10 }), 'gold');
  });

export const wareSonstiges = () =>
  good(({ add, detail }) => {
    const pin = (d) => place(d, { x: 6, y: 14, scale: 1.28 });
    add(limb('36 132, 36 84', [3, 3]), 'inkSoft');
    add(
      pin(
        'M5.62 39.09C-4 27 -1.5 1 23.75 1C49 1 51.5 27 41.88 39.09L25.17 58.82C24.2 59.9 23.3 59.9 22.33 58.82Z',
      ),
      'coral',
    );
    detail(
      pin(
        'M33 3C49 8 51.5 27 41.88 39.09L25.17 58.82C24.6 59.6 24.1 59.7 23.75 59.7C28 46 42 26 33 3Z',
      ),
      'coralDeep',
    );
    add(circle(36.4, 45.7, 12), 'white');
  });

/** Innenseite der Kiepe, liegt hinter den Waren. */
export function kiepeInnen() {
  const pad = createPad();
  pad.add(circle(170, 24, 158, 18), 'basketDeep');
  return { width: 340, height: 130, shapes: pad.shapes };
}

/** Vorderseite der Kiepe, verdeckt den unteren Teil der Waren. */
export function kiepeVorn() {
  const pad = createPad();
  pad.add(
    shape('12 24 c, 60 40, 170 45, 280 40, 328 24 c, 300 122 c, 288 130, 52 130, 40 122 c'),
    'basket',
  );
  weave(pad, toPoints('22 34, 318 34, 44 128, 296 128'), { rows: 4, columns: 9, size: 4.4 });
  pad.add(
    limb('12 24, 90 40, 170 44, 250 40, 328 24', [8, 8, 8, 8, 8], {
      bend: 60,
      start: 'round',
      end: 'round',
    }),
    'basketLight',
  );
  return { width: 340, height: 130, shapes: pad.shapes };
}

/** Stufe 1: ein Spross in der Mini-Kiepe. */
export function stufeNeu() {
  const pad = createPad();
  const { add, detail } = pad;
  add(limb('60 78, 60 40', [3.4, 3]), 'leafDeep');
  add(shape('60 50 c, 34 52, 18 34, 16 18 c, 40 14, 58 28'), 'leaf');
  add(shape('60 42 c, 62 18, 82 6, 104 8 c, 104 30, 88 46'), 'leafDeep');
  add(shape('28 72 c, 92 72 c, 84 112 c, 36 112 c'), 'basket');
  weave(pad, toPoints('28 72, 92 72, 37 114, 83 114'), { rows: 3, columns: 4, size: 2.6 });
  add(bar([26, 72], [94, 72], 5), 'basketLight');
  detail(circle(60, 72, 0.1), 'basketLight');
  return { width: 120, height: 120, shapes: pad.shapes };
}

/** Stufe 2: ein Kompass. */
export function stufeUnterwegs() {
  const pad = createPad();
  const { add, detail } = pad;
  add(circle(60, 16, 9), 'goldDark');
  detail(circle(60, 16, 4), 'white');
  add(circle(60, 66, 46), 'gold');
  add(circle(60, 66, 35), 'white');
  add(shape('80 40 c, 68 74 c, 52 58 c'), 'coral');
  add(shape('40 92 c, 68 74 c, 52 58 c'), 'blue');
  detail(circle(60, 66, 4.5), 'ink');
  return { width: 120, height: 120, shapes: pad.shapes };
}

/** Stufe 3: Giebelhäuser wie am Prinzipalmarkt. */
export function stufeStadt() {
  const pad = createPad();
  const { add, detail } = pad;
  /** Haus mit Treppengiebel, Bogen im Erdgeschoss. */
  const house = (x, width, top, fill, deep) => {
    const step = width / 7;
    const base = 112;
    const eaves = top + step * 3.4;
    add(
      `M${x} ${base}L${x} ${eaves}L${x + step} ${eaves}L${x + step} ${eaves - step * 1.2}` +
        `L${x + step * 2} ${eaves - step * 1.2}L${x + step * 2} ${eaves - step * 2.4}` +
        `L${x + step * 2.8} ${eaves - step * 2.4}L${x + step * 2.8} ${top}` +
        `L${x + step * 4.2} ${top}L${x + step * 4.2} ${eaves - step * 2.4}` +
        `L${x + step * 5} ${eaves - step * 2.4}L${x + step * 5} ${eaves - step * 1.2}` +
        `L${x + step * 6} ${eaves - step * 1.2}L${x + step * 6} ${eaves}L${x + width} ${eaves}` +
        `L${x + width} ${base}Z`,
      fill,
    );
    const [c, r] = [x + width / 2, width * 0.24];
    detail(
      `M${c - r} ${base}L${c - r} ${base - 14}C${c - r} ${base - 14 - r * 1.3} ${c + r} ${base - 14 - r * 1.3} ${c + r} ${base - 14}L${c + r} ${base}Z`,
      deep,
    );
    for (const y of [eaves + 6, eaves + 22]) {
      for (const side of [-1, 1]) {
        const wx = c + side * width * 0.2;
        detail(
          `M${wx - 3.4} ${y}L${wx + 3.4} ${y}L${wx + 3.4} ${y + 9}L${wx - 3.4} ${y + 9}Z`,
          'white',
        );
      }
    }
  };
  house(8, 34, 34, 'sky', 'blueDeep');
  house(78, 34, 40, 'butter', 'goldDark');
  house(39, 42, 12, 'coral', 'coralDeep');
  return { width: 120, height: 120, shapes: pad.shapes };
}

/** Stufe 4: der Pokal. */
export function stufeLegende() {
  const pad = createPad();
  const { add, detail } = pad;
  add(limb('34 30, 10 28, 16 60, 42 62', [4.6, 4.6, 4.6, 4.6], { bend: 20 }), 'goldDark');
  add(limb('86 30, 110 28, 104 60, 78 62', [4.6, 4.6, 4.6, 4.6], { bend: 20 }), 'goldDark');
  add(limb('60 74, 60 98', [7, 9]), 'goldDark');
  add(shape('28 14 c, 92 14 c, 90 50, 76 76, 60 82, 44 76, 30 50'), 'gold');
  detail(shape('66 14 c, 92 14 c, 90 50, 76 76, 60 82 c, 70 50'), 'goldDeep');
  add(shape('38 98 c, 82 98 c, 88 112 c, 32 112 c'), 'ink');
  detail(place('M8 -14L16 -14L4 0L16 14L8 14L-5 0Z', { x: 55, y: 42 }), 'white');
  return { width: 120, height: 120, shapes: pad.shapes };
}
