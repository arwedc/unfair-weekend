/**
 * Stadtplan fürs Onboarding, zum Aufeinanderlegen: `stadtBoden` (See, Promenade, Straßen) und
 * `stadtHaeuser` (Dom, Giebel, Mühle, Bäume), dazu `stadtFlur` als Boden in Perspektive.
 * Das Land ist die goldene Fläche darunter.
 * Alles läuft weit über den Rahmen hinaus, damit beim Hineinzoomen kein Rand zu sehen ist.
 */
import { layDown } from './geometry.mjs';
import { bar, circle, createPad, limb, place, shape } from './parts.mjs';

const WIDTH = 400;
const HEIGHT = 600;
/** Mitte der Altstadt. */
const TOWN = [222, 320];

/** Ring aus einer dicken Linie um einen leicht eiförmigen Kreis. Das Ende überlappt den Anfang. */
function ring(cx, cy, rx, ry, width) {
  const points = Array.from({ length: 27 }, (_, i) => {
    const angle = (i / 24) * Math.PI * 2 - Math.PI / 2;
    const egg = 1 + 0.07 * Math.sin(angle * 2 + 0.6);
    return [cx + Math.cos(angle) * rx * egg, cy + Math.sin(angle) * ry * egg];
  });
  return limb(
    points,
    points.map(() => width),
    { bend: 12 },
  );
}

/** Wasser, Wege und die Promenade rund um die Altstadt. `river` ist der Weg des Flusses. */
function ground(river) {
  const pad = createPad();
  const { detail } = pad;

  // Wiesen
  detail(shape('300 60, 372 30, 470 60, 480 190, 400 214, 330 168'), 'goldDeep');
  detail(shape('-80 236, -10 214, 48 244, 56 300, 10 338, -80 330'), 'goldDeep');

  // Fluss vom See durch die Altstadt nach Norden
  detail(limb(river, [7, 6, 6, 7, 8, 9, 10], { bend: 40 }), 'sky');
  // Der See, zwei Lagen Papier
  detail(
    shape('134 398, 140 424, 104 470, 52 516, -10 548, -90 560, -90 470, -16 452, 44 410, 98 384'),
    'sky',
  );
  detail(
    shape('112 412, 112 428, 82 462, 34 500, -20 524, -90 532, -90 494, -8 476, 54 430, 92 404'),
    'skyLight',
  );

  // Hauptstraßen
  for (const [points, width] of [
    ['-90 150, 60 232, 150 268', 6],
    ['292 366, 380 420, 520 470', 6],
    ['226 -90, 206 90, 214 232', 6],
    ['216 408, 196 520, 210 900', 6],
    ['310 296, 390 268, 520 280', 5],
    ['-90 640, 30 584, 196 540, 330 600, 540 660', 5],
    ['60 -90, 78 60, 60 232', 4],
    ['300 -90, 344 200, 326 288', 4],
    ['384 420, 356 520, 392 900', 4],
  ]) {
    detail(limb(points, points.split(',').fill(width), { bend: 46 }), 'butter');
  }
  // Gassen in der Altstadt
  for (const points of [
    '150 268, 222 326, 292 366',
    '214 232, 222 326, 216 408',
    '222 326, 310 296',
  ]) {
    detail(limb(points, points.split(',').fill(3.4), { bend: 20 }), 'butter');
  }
  // Promenade zuletzt: Sie deckt die Enden der Straßen ab.
  detail(ring(...TOWN, 96, 90, 9), 'goldDeep');

  return pad.shapes;
}

export function stadtBoden() {
  const shapes = ground('120 412, 168 372, 190 300, 250 236, 262 150, 330 70, 352 -90');
  return { width: WIDTH, height: HEIGHT, shapes };
}

/**
 * Derselbe Plan als Boden unter der Figur mit der Nadel (Schluss von „Entdecken“). Die Mitte der
 * Altstadt liegt bei (136, 130), dort steckt die Nadel. Die Perspektive ist hier eingerechnet,
 * eine gekippte Ansicht wäre auf dem Gerät um ein Vielfaches größer. Der Fluss verschwindet hinter
 * der Nadel.
 */
export function stadtFlur() {
  const lay = (d) =>
    layDown(d, {
      from: TOWN,
      to: [136, 130],
      scale: 1.7,
      angle: 66,
      distance: 520,
      near: 500,
      left: -40,
      right: 440,
    });
  const shapes = ground('120 412, 168 372, 190 300, 226 236, 222 150, 200 70, 190 -90')
    .map((item) => ({ ...item, d: lay(item.d) }))
    .filter((item) => item.d);
  return { width: WIDTH, height: 390, shapes };
}

/** Haus mit Treppengiebel wie am Prinzipalmarkt, Ursprung unten in der Mitte. */
export function gable(width, height, steps = 3) {
  const half = width / 2;
  const stepX = half / (steps + 0.6);
  const rise = width * 0.2;
  let d = `M${-half} 0L${-half} ${-height}`;
  for (let i = 1; i <= steps; i++) {
    d += `L${-half + stepX * i} ${-height - rise * (i - 1)}L${-half + stepX * i} ${-height - rise * i}`;
  }
  d += `L${half - stepX * steps} ${-height - rise * steps}`;
  for (let i = steps; i >= 1; i--) {
    d += `L${half - stepX * i} ${-height - rise * (i - 1)}L${half - stepX * (i - 1)} ${-height - rise * (i - 1)}`;
  }
  return `${d}L${half} 0Z`;
}

/** Türen und Fenster als kleine Bögen. */
const arch = (x, y, width, height) =>
  `M${x - width / 2} ${y}L${x - width / 2} ${y - height + width / 2}` +
  `C${x - width / 2} ${y - height - width * 0.16} ${x + width / 2} ${y - height - width * 0.16} ${x + width / 2} ${y - height + width / 2}` +
  `L${x + width / 2} ${y}Z`;

/** Alles, was auf der Karte steht und einen versetzten Schatten wirft. */
export function stadtHaeuser() {
  const pad = createPad();
  const { add, detail } = pad;

  const tree = (x, y, scale = 1) => {
    const at = (d) => place(d, { x, y, scale });
    add(at(bar([0, 0], [0, -14], 1.8)), 'goldDark');
    add(at(circle(0, -22, 11, 12)), 'leaf');
    detail(at(shape('2 -34 c, 11 -30, 11 -14, 2 -10 c')), 'leafDeep');
  };

  // Dom mit zwei Türmen
  const dom = (d) => place(d, { x: 222, y: 352, scale: 1.05 });
  add(dom('M-8 0L-8 -40L40 -40L40 0Z'), 'cream');
  add(dom('M-12 -40L-2 -58L46 -58L44 -40Z'), 'coral');
  detail(dom(arch(6, -8, 7, 20)), 'creamDeep');
  detail(dom(arch(20, -8, 7, 20)), 'creamDeep');
  detail(dom(arch(34, -8, 7, 20)), 'creamDeep');
  add(dom('M-44 0L-44 -66L-28 -66L-28 0Z'), 'cream');
  add(dom('M-22 0L-22 -66L-6 -66L-6 0Z'), 'cream');
  detail(dom('M-35 0L-35 -66L-28 -66L-28 0Z'), 'creamDeep');
  detail(dom('M-13 0L-13 -66L-6 -66L-6 0Z'), 'creamDeep');
  add(dom('M-28 0L-28 -46L-22 -46L-22 0Z'), 'creamDeep');
  add(dom('M-46 -65L-36 -98L-26 -65Z'), 'blue');
  add(dom('M-24 -65L-14 -98L-4 -65Z'), 'blue');
  detail(dom('M-36 -98L-26 -65L-34 -65Z'), 'blueDeep');
  detail(dom('M-14 -98L-4 -65L-12 -65Z'), 'blueDeep');

  // Giebelhäuser
  const row = (d, x) => place(d, { x, y: 214 });
  add(row(gable(34, 38), 300), 'coral');
  add(row(gable(32, 46), 332), 'cream');
  add(row(gable(34, 34), 364), 'blueLight');
  for (const [x, fill, base] of [
    [300, 'coralDeep', 0],
    [332, 'creamDeep', -4],
    [364, 'blueDeep', 2],
  ]) {
    detail(row(arch(0, 0, 9, 15), x), fill);
    detail(row(arch(-8, -20 + base, 5, 9), x), fill);
    detail(row(arch(8, -20 + base, 5, 9), x), fill);
  }

  // Windmühle auf der Wiese. Weiter oben stünde sie auf kleinen Geräten hinter dem Schriftzug.
  const mill = (d) => place(d, { x: 54, y: 318, scale: 1.02 });
  add(mill('M-19 0L-11 -52L11 -52L19 0Z'), 'cream');
  detail(mill('M4 0L2 -52L11 -52L19 0Z'), 'creamDeep');
  detail(mill(arch(-4, 0, 10, 17)), 'goldDark');
  add(mill(shape('-14 -51 c, -10 -66, 10 -66, 14 -51 c')), 'ink');
  for (const angle of [22, 112, 202, 292]) {
    const wing = (d) => mill(place(d, { x: 0, y: -57, rotate: angle }));
    add(wing(bar([0, 0], [0, -44], 1.5)), 'ink');
    add(wing('M1.5 -12L12 -12L12 -44L1.5 -44Z'), 'coral');
  }
  add(mill(circle(0, -57, 3.4)), 'gold');

  // Boot auf dem See
  const boat = (d) => place(d, { x: 52, y: 470, rotate: -8 });
  add(boat('M-19 0L21 0L13 10L-12 10Z'), 'coral');
  add(boat('M-1 -3L-1 -40L-19 -3Z'), 'white');
  add(boat('M2 -3L2 -34L18 -3Z'), 'creamDeep');

  for (const [x, y, scale] of [
    [132, 246, 0.9],
    [150, 240, 1.1],
    [326, 352, 1],
    [118, 366, 1],
    [104, 372, 0.8],
    [318, 122, 1.1],
    [336, 128, 0.85],
    [74, 188, 1],
    [282, 470, 1.05],
    [300, 476, 0.85],
    [146, 500, 1],
  ]) {
    tree(x, y, scale);
  }

  // Kleine Dinge, kleiner Schatten.
  return { width: WIDTH, height: HEIGHT, ghost: [7, -5], shapes: pad.shapes };
}
