/**
 * Die beiden Startstädte für die Startseite der Website (`apps/web/scripts/figures.ts`): St. Lamberti
 * in Münster, der Kölner Dom und die Silhouette hinter der Schlange. Ursprung unten in der Mitte,
 * oben ist negativ.
 *
 * Kein Maßstab, aber erkennbar: Lamberti mit den drei Käfigen und dem Licht in der Türmerstube, der
 * Dom mit zwei Spitzen und dem Stern.
 */
import { gable } from './city.mjs';
import { bar, circle, createPad, limb, place, shape } from './parts.mjs';

/** Spitzbogen: Fenster und Portale, `y` ist die Unterkante. */
const lancet = (x, y, width, height) => {
  const [left, right] = [x - width / 2, x + width / 2];
  const shoulder = y - height + width * 0.8;
  return (
    `M${left} ${y}L${left} ${shoulder}` +
    `C${left} ${shoulder - width * 0.42} ${x - width * 0.18} ${y - height + width * 0.12} ${x} ${y - height}` +
    `C${x + width * 0.18} ${y - height + width * 0.12} ${right} ${shoulder - width * 0.42} ${right} ${shoulder}` +
    `L${right} ${y}Z`
  );
};

const box = (x, y, width, height) =>
  `M${x} ${y}L${x + width} ${y}L${x + width} ${y - height}L${x} ${y - height}Z`;
const spike = (x, y, width, height) =>
  `M${x - width / 2} ${y}L${x} ${y - height}L${x + width / 2} ${y}Z`;
/** Rechte Hälfte einer Spitze, liegt im Schatten. */
const spikeShade = (x, y, width, height) =>
  `M${x + width * 0.08} ${y}L${x} ${y - height}L${x + width / 2} ${y}Z`;

/** St. Lamberti: heller Sandstein, Kupferdach. Die Türmerstube liegt bei y = −330. */
export function lamberti() {
  const pad = createPad();
  const { add, detail } = pad;

  // Kirchenschiff hinter dem Turm
  add(shape('24 -96 c, 40 -150 c, 172 -150 c, 184 -96 c'), 'leaf');
  detail(shape('112 -150 c, 172 -150 c, 184 -96 c, 118 -96 c'), 'leafDeep');
  add(box(30, 0, 148, 98), 'cream');
  detail(box(116, 0, 62, 98), 'creamDeep');
  for (const x of [66, 100, 134, 160]) detail(lancet(x, -20, 17, 62), 'inkSoft');
  for (const x of [84, 118, 148, 176]) add(box(x - 4, 0, 8, 88), 'cream');

  // Turmschaft mit Strebepfeilern
  add(box(-40, 0, 80, 262), 'cream');
  detail(box(10, 0, 30, 262), 'creamDeep');
  add(shape('-50 0 c, -50 -110 c, -38 -128 c, -38 0 c'), 'cream');
  add(shape('50 0 c, 50 -110 c, 38 -128 c, 38 0 c'), 'creamDeep');
  detail(lancet(0, 0, 34, 62), 'goldDark');
  detail(lancet(0, 0, 22, 50), 'inkSoft');
  detail(lancet(0, -80, 24, 62), 'inkSoft');
  // Uhr
  add(circle(0, -166, 17, 17), 'gold');
  detail(circle(0, -166, 12.5, 12.5), 'cream');
  detail(bar([0, -166], [0, -175], 1.3), 'ink');
  detail(bar([0, -166], [6, -163], 1.3), 'ink');
  // Die drei Käfige der Täufer
  for (const [x, y] of [
    [-21, -200],
    [0, -206],
    [21, -200],
  ]) {
    detail(bar([x, y - 22], [x, y - 14], 0.9), 'ink');
    detail(
      shape(
        `${x - 6.5} ${y} c, ${x - 6.5} ${y - 11}, ${x} ${y - 16}, ${x + 6.5} ${y - 11}, ${x + 6.5} ${y} c`,
      ),
      'inkSoft',
    );
  }
  detail(lancet(-17, -226, 13, 26), 'inkSoft');
  detail(lancet(17, -226, 13, 26), 'inkSoft');

  // Umlauf und Achteck mit der Türmerstube
  add(bar([-45, -262], [45, -262], 5), 'creamDeep');
  for (const x of [-42, 42]) add(spike(x, -264, 11, 34), 'cream');
  add(box(-29, -262, 58, 86), 'cream');
  detail(box(8, -262, 21, 86), 'creamDeep');
  detail(lancet(-13, -278, 11, 40), 'inkSoft');
  detail(lancet(13, -278, 11, 40), 'inkSoft');
  detail(lancet(0, -326, 13, 17), 'gold');
  add(bar([-34, -348], [34, -348], 4.4), 'creamDeep');
  for (const x of [-32, 32]) add(spike(x, -350, 9, 26), 'cream');

  // Durchbrochener Helm
  add(spike(0, -348, 52, 104), 'cream');
  detail(spikeShade(0, -348, 52, 104), 'creamDeep');
  for (const [y, width, height] of [
    [-356, 11, 20],
    [-384, 8, 17],
    [-408, 5, 13],
  ]) {
    detail(lancet(-width * 0.72, y, width * 0.8, height), 'inkSoft');
    detail(lancet(width * 0.72, y, width * 0.8, height), 'inkSoft');
  }
  add(bar([0, -450], [0, -464], 1.4), 'goldDark');
  add(circle(0, -453, 3.6, 3.6), 'gold');
  return { width: 240, height: 480, shapes: pad.shapes };
}

/** Der Kölner Dom von Westen: dunkler Stein, warmes Licht. Die Plattform liegt bei y = −322. */
export function koelnerDom() {
  const pad = createPad();
  const { add, detail } = pad;

  // Dachreiter mit dem Stern hinter der Fassade
  add(spike(0, -270, 26, 112), 'leafDeep');
  add(
    shape(
      '0 -406 c, 3 -396 c, 13 -396 c, 5 -390 c, 8 -380 c, 0 -386 c, -8 -380 c, -5 -390 c, -13 -396 c, -3 -396 c',
    ),
    'gold',
  );

  // Mitte: Portal, großes Fenster, Giebel
  add(box(-40, 0, 80, 236), 'inkSoft');
  add(spike(0, -232, 80, 66), 'inkSoft');
  detail(lancet(0, -96, 44, 118), 'goldDeep');
  for (const x of [-11, 0, 11]) detail(bar([x, -98], [x, -196], 1.4), 'inkSoft');
  detail(bar([-21, -140], [21, -140], 1.4), 'inkSoft');
  add(spike(0, -40, 62, 62), 'inkMid');
  detail(lancet(0, 0, 40, 64), 'goldDark');
  detail(lancet(0, 0, 26, 50), 'ink');
  detail(circle(0, -246, 7, 7), 'goldDeep');

  for (const side of [-1, 1]) {
    const x = side * 72;
    // Schaft
    add(box(x - 36, 0, 72, 236), 'inkSoft');
    detail(box(x + 8, 0, 28, 236), 'inkMid');
    for (const edge of [-36, -4, 28]) add(box(x + edge, 0, 8, 246), 'inkSoft');
    detail(box(x + 28, 0, 8, 246), 'inkMid');
    add(spike(x, -30, 54, 52), 'inkMid');
    detail(lancet(x, 0, 30, 50), 'goldDark');
    detail(lancet(x, 0, 19, 39), 'ink');
    for (const dx of [-15, 17]) {
      detail(lancet(x + dx, -92, 14, 52), 'goldDeep');
      detail(lancet(x + dx, -162, 14, 58), 'goldDeep');
    }
    for (const edge of [-32, 0, 32]) add(spike(x + edge, -240, 11, 36), 'inkSoft');
    // Achteck
    add(box(x - 25, -236, 50, 84), 'inkSoft');
    detail(box(x + 6, -236, 19, 84), 'inkMid');
    detail(lancet(x - 11, -248, 12, 56), 'goldDeep');
    detail(lancet(x + 13, -248, 12, 56), 'goldDeep');
    for (const edge of [-25, 25]) add(spike(x + edge, -316, 10, 32), 'inkSoft');
    // Helm mit Kreuzblume
    add(spike(x, -318, 48, 178), 'inkSoft');
    detail(spikeShade(x, -318, 48, 178), 'inkMid');
    for (const [y, width, height] of [
      [-330, 9, 24],
      [-366, 7, 22],
      [-400, 5, 18],
      [-428, 3.6, 14],
    ]) {
      detail(lancet(x - width * 0.75, y, width * 0.8, height), 'goldDark');
      detail(lancet(x + width * 0.75, y, width * 0.8, height), 'goldDark');
    }
    add(bar([x, -492], [x, -512], 2), 'inkSoft');
    add(bar([x - 6, -503], [x + 6, -503], 2.4), 'inkSoft');
  }
  return { width: 240, height: 520, shapes: pad.shapes };
}

/**
 * Umrisse von Münster (rechts, am Laden) und Köln (links) als eine Fläche. Die Kachel ist 2200 breit
 * und lässt sich nebeneinander legen, unten steht sie auf y = 0.
 */
export function skyline() {
  const pad = createPad();
  const { add } = pad;
  const at = (shapes, x, scale) => {
    for (const { d, ghost } of shapes) if (ghost) add(place(d, { x, y: 0, scale }), 'cream');
  };
  const house = (x, width, height, steps) =>
    add(place(gable(width, height, steps), { x, y: 0 }), 'cream');
  const roof = (x, width, height, rise) =>
    add(
      `M${x} 0L${x} ${-height}L${x + width / 2} ${-height - rise}L${x + width} ${-height}L${x + width} 0Z`,
      'cream',
    );
  const tree = (x, scale) => {
    add(place(bar([0, 0], [0, -40], 3.4), { x, y: 0, scale }), 'cream');
    add(place(circle(0, -58, 27, 31), { x, y: 0, scale }), 'cream');
  };

  // Köln: Dom, Hohenzollernbrücke, Häuser am Rhein
  at(koelnerDom().shapes, 560, 0.52);
  roof(676, 74, 86, 40);
  roof(750, 62, 104, 34);
  roof(812, 70, 78, 38);
  for (const x of [60, 200, 340]) {
    add(
      limb(
        [
          [x, -6],
          [x + 22, -58],
          [x + 70, -82],
          [x + 118, -58],
          [x + 140, -6],
        ],
        [4, 4, 4, 4, 4],
        { bend: 40 },
      ),
      'cream',
    );
    for (const dx of [35, 58, 82, 105])
      add(bar([x + dx, -14], [x + dx, dx === 35 || dx === 105 ? -66 : -78], 1.6), 'cream');
  }
  add('M40 0L40 -16L500 -16L500 0Z', 'cream');
  tree(920, 0.9);
  tree(968, 1.15);
  tree(1018, 0.8);

  // Münster: Windmühle, Giebel am Prinzipalmarkt, Lamberti
  const mill = (d) => place(d, { x: 1140, y: 0, scale: 2 });
  add(mill('M-19 0L-11 -52L11 -52L19 0Z'), 'cream');
  add(mill(shape('-14 -51 c, -10 -66, 10 -66, 14 -51 c')), 'cream');
  for (const angle of [22, 112, 202, 292]) {
    const wing = (d) => mill(place(d, { x: 0, y: -57, rotate: angle }));
    add(wing(bar([0, 0], [0, -44], 1.5)), 'cream');
    add(wing('M1.5 -12L12 -12L12 -44L1.5 -44Z'), 'cream');
  }
  tree(1236, 0.95);
  tree(1290, 0.75);
  house(1368, 78, 96, 4);
  house(1446, 74, 118, 4);
  house(1520, 78, 88, 4);
  house(1598, 74, 108, 4);
  at(lamberti().shapes, 1700, 0.56);
  house(1858, 76, 92, 4);
  house(1934, 74, 114, 4);
  tree(2024, 1.05);
  tree(2078, 0.8);
  roof(2110, 64, 74, 34);
  return { width: 2200, height: 280, shapes: pad.shapes };
}
