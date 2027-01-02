/** Szenen für Leerzustände, Hinweise und besondere Momente. */
import { bar, circle, createPad, limb, place, shape, SKIN, toPoints } from './parts.mjs';
import { weave } from './hero.mjs';

/** Großer Bogen hinter den Halbfiguren, wie bei den Kategorien, nur breiter. */
const wide = (width, height, top) =>
  `M8 ${top + 14}C8 ${top + 5} 13 ${top} 22 ${top}` +
  `C${width * 0.52} ${top} ${width - 8} ${top + (height - top) * 0.14} ${width - 8} ${height}` +
  `L8 ${height}Z`;

/** Ausguck: steht in der Kiepe wie im Mastkorb und sucht mit dem Fernrohr. */
export function ausguck() {
  const pad = createPad();
  const { add, detail } = pad;
  const skin = SKIN.brown;

  // Fernrohr, der hintere Arm stützt es vorn
  pad.hand('fist', 232, 86, 6, skin, { scale: 1.2 });
  add(limb('178 150, 222 146, 234 84', [17, 14, 10], { bend: 24 }), 'blueDeep');
  add(limb('172 84, 232 66', [8, 9.5]), 'coralDeep');
  add(limb('226 69, 286 50', [11.5, 13.5]), 'coral');
  add(limb('280 53, 294 48', [16, 16]), 'ink');
  detail(limb('226 69, 232 67', [11.6, 11.8]), 'ink');

  pad.neck([140, 146], [146, 104], 12, skin);
  add(shape('114 138, 140 130 c, 164 136, 186 160, 186 240 c, 96 240 c, 98 162'), 'blue');
  detail(shape('150 132 c, 164 136, 186 160, 186 240 c, 156 240 c, 152 190'), 'blueDeep');
  pad.head(150, 82, { scale: 1.2, rotate: -10, skin, hair: 'curly' });

  // Naher Arm hält das Fernrohr am Auge
  add(limb('114 158, 122 210, 178 100', [19, 16, 11], { bend: 28, start: 'round' }), 'blueLight');
  pad.hand('fist', 180, 98, 20, skin, { scale: 1.2 });

  // Kiepe als Mastkorb
  add(shape('62 208 c, 226 208 c, 206 316 c, 192 326, 98 326, 82 316 c'), 'basket');
  weave(pad, toPoints('62 208, 226 208, 82 322, 206 322'), { rows: 5, columns: 5, size: 5 });
  add(bar([58, 208], [230, 208], 9), 'basketLight');

  return { width: 300, height: 330, plane: wide(300, 330, 128), shapes: pad.shapes };
}

/** Eintrittskarte mit Kerben und Abriss, Mittelpunkt im Ursprung. */
function ticketShape(w, h, notch) {
  const [x, y, cut] = [w / 2, h / 2, w * 0.22];
  return {
    main: `M${-x} ${-y}L${cut - notch} ${-y}C${cut - notch} ${-y + notch * 1.3} ${cut + notch} ${-y + notch * 1.3} ${cut + notch} ${-y}L${x} ${-y}L${x} ${y}L${cut + notch} ${y}C${cut + notch} ${y - notch * 1.3} ${cut - notch} ${y - notch * 1.3} ${cut - notch} ${y}L${-x} ${y}Z`,
    stub: `M${cut} ${-y + notch}C${cut + notch * 0.8} ${-y + notch * 0.9} ${cut + notch} ${-y + notch * 0.5} ${cut + notch} ${-y}L${x} ${-y}L${x} ${y}L${cut + notch} ${y}C${cut + notch} ${y - notch * 0.5} ${cut + notch * 0.8} ${y - notch * 0.9} ${cut} ${y - notch}Z`,
    cut,
  };
}

/** Ticket: trägt eine riesige Eintrittskarte vor sich her. */
export function ticket() {
  const pad = createPad();
  const { add, detail } = pad;
  const skin = SKIN.light;

  // Beine
  add(limb('126 366, 104 386', [9, 8]), skin[1]);
  pad.shoe(98, 394, 48, { color: 'ink', sole: 'creamDeep' });
  add(limb('168 258, 166 330, 116 376', [27, 19, 13], { bend: 34 }), 'blueDeep');
  add(limb('244 376, 246 400', [9, 8.5]), skin[0]);
  pad.shoe(246, 408, -8, { color: 'ink', sole: 'creamDeep' });
  add(limb('190 252, 240 316, 244 384', [30, 21, 14], { bend: 34 }), 'blue');

  // Oberkörper und Kopf
  add(limb('214 158, 262 150, 280 196', [17, 14, 11], { bend: 22 }), 'goldDeep');
  add(shape('152 142, 180 132 c, 206 140, 222 164, 224 262 c, 136 258 c, 138 164'), 'gold');
  pad.neck([182, 142], [188, 104], 11.6, skin);
  pad.head(194, 82, { scale: 1.12, skin, hair: 'long', hairColor: 'hairBrown' });

  // Karte
  const at = (d) => place(d, { x: 196, y: 232, rotate: -7 });
  const card = ticketShape(238, 124, 13);
  add(at(card.main), 'coral');
  detail(at(card.stub), 'coralDeep');
  for (let i = 0; i < 5; i++) {
    detail(at(bar([card.cut, -34 + i * 17], [card.cut, -27 + i * 17], 1.8)), 'coralLight');
  }
  detail(at(bar([-94, -30], [-18, -30], 6.5)), 'white');
  detail(at(bar([-94, -8], [16, -8], 4)), 'coralLight');
  detail(at(bar([-94, 9], [-10, 9], 4)), 'coralLight');
  detail(at(circle(-82, 36, 11)), 'gold');
  for (const [i, width] of [4, 2, 5, 2, 3].entries()) {
    const x = 74 + i * 9;
    detail(at(`M${x} -34L${x + width} -34L${x + width} 34L${x} 34Z`), 'white');
  }

  // Hände greifen um die Kanten
  add(limb('148 164, 96 176, 84 216', [18, 15, 12], { bend: 24, start: 'round' }), 'butter');
  pad.hand('fist', 84, 220, 176, skin, { scale: 1.25 });
  pad.hand('fist', 288, 176, 190, skin, { scale: 1.25 });

  return { width: 350, height: 424, shapes: pad.shapes };
}

/** Kabel: hält Stecker und Buchse, zwischen beiden fehlt die Verbindung. */
export function kabel() {
  const pad = createPad();
  const { add, detail } = pad;
  const skin = SKIN.dark;

  // Kabel hängen aus beiden Händen und liegen in Schlaufen
  add(
    limb('60 138, 52 214, 34 262, 96 268, 118 236', [3.6, 3.6, 3.6, 3.6, 3.6], { bend: 34 }),
    'inkSoft',
  );
  add(
    limb('262 128, 268 206, 292 258, 226 272, 214 240', [3.6, 3.6, 3.6, 3.6, 3.6], { bend: 34 }),
    'inkSoft',
  );

  // Hinterer Arm mit Buchse
  add(limb('262 134, 259 104', [12, 12], { start: 'round' }), 'blue');
  add(limb('260 108, 257 78', [15, 17]), 'blueDeep');
  pad.hand('fist', 254, 140, 40, skin, { scale: 1.2 });
  add(limb('192 160, 232 196, 256 142', [18, 15, 11], { bend: 26 }), 'coralDeep');

  // Oberkörper
  pad.neck([156, 150], [160, 110], 12, skin);
  add(shape('128 144, 154 134 c, 180 142, 200 166, 200 276 c, 110 276 c, 112 168'), 'coral');
  detail(shape('168 137 c, 180 142, 200 166, 200 276 c, 172 276 c, 166 196'), 'coralDeep');
  pad.head(164, 88, { scale: 1.24, rotate: 8, skin, hair: 'beard', mouth: 'flat' });

  // Naher Arm mit Stecker
  add(limb('62 140, 66 110', [12, 12], { start: 'round' }), 'gold');
  add(limb('65 114, 69 84', [15, 16]), 'goldDeep');
  add(limb('62 86, 64 66', [2.8, 2.8], { end: 'round' }), 'steelDeep');
  add(limb('76 88, 78 68', [2.8, 2.8], { end: 'round' }), 'steelDeep');
  pad.hand('fist', 68, 144, -34, skin, { scale: 1.2 });
  add(limb('128 164, 84 206, 68 148', [20, 16, 11.5], { bend: 26, start: 'round' }), 'coralLight');

  // Kleine Blitze: Hier fehlt etwas
  detail(
    place('M4 -20L16 -20L8 -4L18 -4L-6 22L0 4L-10 4Z', { x: 222, y: 48, rotate: 10 }),
    'coral',
  );
  detail(
    place('M4 -20L16 -20L8 -4L18 -4L-6 22L0 4L-10 4Z', { x: 104, y: 44, rotate: -14, scale: 0.7 }),
    'gold',
  );

  return { width: 320, height: 280, plane: wide(320, 280, 104), shapes: pad.shapes };
}

/** Pause: lehnt an der Kiepe, Hut im Gesicht, Beine lang. */
export function pause() {
  const pad = createPad();
  const { add, detail } = pad;
  const skin = SKIN.tan;

  // Kiepe steht hinter dem Rücken
  add(limb('92 96, 74 30', [9, 8.5], { end: 'round' }), 'bread');
  add(limb('118 96, 124 26', [14, 14]), 'coral');
  add(circle(124, 26, 14, 5.5, 4), 'coralDeep');
  add(shape('50 92 c, 158 92 c, 146 236 c, 134 246, 76 246, 62 236 c'), 'basket');
  weave(pad, toPoints('50 92, 158 92, 62 242, 146 242'), { rows: 6, columns: 4, size: 4.6 });
  add(bar([46, 92], [162, 92], 8), 'basketLight');

  // Hinteres Bein aufgestellt
  add(limb('316 226, 320 234', [9, 9]), skin[1]);
  pad.shoe(322, 238, 0, { color: 'coral', sole: 'coralDeep' });
  add(limb('214 226, 286 160, 312 224', [27, 20, 13], { bend: 30 }), 'inkSoft');
  // Vorderes Bein ausgestreckt
  add(limb('362 234, 384 232', [9, 8.5]), skin[0]);
  pad.shoe(392, 226, -74, { color: 'coral', sole: 'coralDeep' });
  add(limb('210 226, 300 222, 372 234', [29, 21, 14], { bend: 40 }), 'ink');

  // Oberkörper lehnt zurück
  add(
    shape('136 128, 160 120 c, 188 134, 212 176, 238 214, 236 248 c, 178 250 c, 152 212'),
    'blue',
  );
  add(limb('148 146, 128 188', [16, 13], { start: 'round' }), 'blueDeep');
  pad.neck([162, 132], [160, 104], 11.4, skin);
  pad.head(162, 82, { scale: 1.1, rotate: -24, skin, hair: 'short', mood: 'calm' });
  // Hut rutscht ins Gesicht
  const hat = (d) => place(d, { x: 172, y: 74, rotate: 34, scale: 1.02 });
  add(hat(shape('-24 -8 c, -22 -34, -6 -44, 10 -38, 22 -40, 26 -8 c')), 'gold');
  add(hat(shape('-46 -2, -26 -10, 26 -10, 46 -3, 28 1, -26 2')), 'gold');
  detail(hat(shape('-24 -17 c, 25 -17 c, 26 -9 c, -25 -9 c')), 'goldDark');
  // Hände auf dem Bauch
  add(limb('160 146, 168 204, 214 196', [18, 15, 11], { bend: 26, start: 'round' }), 'blueLight');
  pad.hand('flat', 214, 197, 78, skin, { scale: 1.12 });

  return {
    width: 420,
    height: 260,
    plane: 'M20 251C20 176 96 146 176 146C300 146 404 176 404 237C404 246 399 251 390 251Z',
    shapes: pad.shapes,
  };
}

/** Jubel: springt mit Konfetti in den Formen des Logos. */
export function jubel() {
  const pad = createPad();
  const { add, detail } = pad;
  const skin = SKIN.dark;

  // Hinterer Arm
  pad.hand('wave', 292, 62, 26, skin, { scale: 1.15 });
  add(limb('278 92, 294 58', [9.5, 8]), skin[0]);
  add(limb('214 158, 256 150, 284 82', [17, 14.5, 11], { bend: 28 }), 'goldDeep');

  // Beine im Sprung
  add(limb('92 288, 66 280', [9, 8]), skin[1]);
  pad.shoe(58, 278, 108, { color: 'coral', sole: 'white' });
  add(limb('176 252, 142 322, 82 286', [27, 19, 13], { bend: 32 }), 'blueDeep');
  add(limb('296 324, 318 338', [9, 8.5]), skin[0]);
  pad.shoe(324, 342, 28, { color: 'coral', sole: 'white' });
  add(limb('198 250, 262 284, 304 328', [30, 21, 14], { bend: 34 }), 'blue');

  // Oberkörper
  add(
    shape('158 146, 186 136 c, 212 144, 228 168, 222 218, 232 276 c, 144 274 c, 152 214, 142 168'),
    'gold',
  );
  detail(shape('198 139 c, 212 144, 228 168, 222 218, 232 276 c, 204 276 c, 200 208'), 'goldDeep');
  pad.neck([186, 148], [190, 110], 11.6, skin);
  pad.head(194, 86, {
    scale: 1.14,
    rotate: -14,
    skin,
    hair: 'headband',
    accent: 'coral',
    mood: 'happy',
  });

  // Naher Arm
  pad.hand('wave', 88, 66, -18, skin, { scale: 1.15, flip: true });
  add(limb('102 98, 88 62', [9.5, 8]), skin[0]);
  add(limb('158 164, 120 158, 98 88', [19, 16, 11.5], { bend: 28, start: 'round' }), 'butter');

  // Konfetti: Winkel, Bogen, Punkte
  const angle = 'M8 -14L16 -14L4 0L16 14L8 14L-5 0Z';
  const foot = 'M-9 -10C2 -6 8 2 9 10L-9 10Z';
  detail(place(angle, { x: 40, y: 146, rotate: -20 }), 'ink');
  detail(place(angle, { x: 330, y: 176, rotate: 160 }), 'blue');
  detail(place(foot, { x: 148, y: 26, rotate: 30 }), 'coral');
  detail(place(foot, { x: 338, y: 96, rotate: -40 }), 'gold');
  detail(place(foot, { x: 40, y: 214, rotate: 80 }), 'sky');
  detail(circle(236, 28, 6), 'blue');
  detail(circle(52, 40, 5), 'gold');
  detail(circle(306, 242, 5), 'coral');
  detail(circle(116, 350, 5), 'gold');

  return { width: 370, height: 370, shapes: pad.shapes };
}

/** Herz: umarmt ein riesiges Herz. */
export function herz() {
  const pad = createPad();
  const { add, detail } = pad;
  const skin = SKIN.light;

  pad.neck([136, 118], [140, 84], 12, skin);
  add(shape('108 114, 134 104 c, 160 112, 180 134, 180 260 c, 90 260 c, 92 136'), 'ink');
  add(limb('172 134, 226 160, 206 214', [18, 15, 11.5], { bend: 28 }), 'inkMid');
  pad.head(142, 60, {
    scale: 1.22,
    rotate: 12,
    skin,
    hair: 'bun',
    hairColor: 'hairBrown',
    mood: 'happy',
  });

  const heart =
    'M0 74C-26 54 -88 18 -88 -30C-88 -62 -64 -80 -42 -80C-22 -80 -8 -68 0 -52C8 -68 22 -80 42 -80C64 -80 88 -62 88 -30C88 18 26 54 0 74Z';
  add(place(heart, { x: 142, y: 194, rotate: -6 }), 'coral');
  detail(
    place('M0 74C8 40 40 10 54 -78C74 -72 88 -54 88 -30C88 18 26 54 0 74Z', {
      x: 142,
      y: 194,
      rotate: -6,
    }),
    'coralDeep',
  );

  // Arme schließen sich vor dem Herz
  pad.hand('flat', 190, 210, -108, skin, { scale: 1.2, flip: true });
  add(limb('234 160, 224 202, 190 208', [13, 12.5, 10], { bend: 18, start: 'round' }), 'inkMid');
  add(
    limb('106 134, 44 164, 60 226, 128 220', [19, 16, 14.5, 11.5], { bend: 32, start: 'round' }),
    'inkSoft',
  );
  pad.hand('flat', 128, 220, 80, skin, { scale: 1.2 });

  return { width: 270, height: 262, plane: wide(270, 262, 92), shapes: pad.shapes };
}

/** Crew: drei Freunde, Arme über den Schultern. */
export function crew() {
  const pad = createPad();
  const { add, detail } = pad;
  const [left, middle, right] = [SKIN.dark, SKIN.light, SKIN.tan];

  // Rechts: winkt
  pad.hand('wave', 342, 78, 14, right, { scale: 1.16 });
  add(limb('330 108, 342 74', [9.5, 8.5]), right[0]);
  add(limb('286 172, 316 180, 334 100', [17, 15, 12], { bend: 24 }), 'goldDeep');
  pad.neck([262, 158], [264, 122], 12, right);
  add(shape('234 152, 260 144 c, 284 150, 302 174, 304 270 c, 216 270 c, 218 174'), 'cream');
  detail(shape('272 146 c, 284 150, 302 174, 304 270 c, 276 270 c, 270 200'), 'creamDeep');
  pad.head(268, 100, {
    scale: 1.18,
    rotate: 6,
    skin: right,
    hair: 'hat',
    accent: 'coral',
    accentDeep: 'coralDeep',
  });

  // Links: hebt den Becher
  add(limb('62 172, 30 188, 32 112', [16, 14, 11], { bend: 22 }), 'blueDeep');
  add(shape('18 62 c, 50 62 c, 46 98 c, 22 98 c'), 'skyLight');
  add(shape('20 74 c, 48 74 c, 46 98 c, 22 98 c'), 'gold');
  pad.hand('fist', 32, 108, 0, left, { scale: 1.2 });
  pad.neck([92, 162], [96, 126], 12, left);
  add(shape('64 156, 90 148 c, 114 154, 132 178, 134 270 c, 46 270 c, 48 178'), 'blue');
  pad.head(100, 104, { scale: 1.18, rotate: -4, skin: left, hair: 'beard' });

  // Mitte: etwas größer, Arme um beide
  pad.neck([176, 142], [178, 102], 12.4, middle);
  add(shape('146 136, 174 126 c, 202 134, 222 160, 222 270 c, 130 270 c, 130 160'), 'coral');
  detail(shape('188 129 c, 202 134, 222 160, 222 270 c, 192 270 c, 186 192'), 'coralDeep');
  pad.head(182, 80, {
    scale: 1.22,
    rotate: 4,
    skin: middle,
    hair: 'long',
    hairColor: 'hairBrown',
    mood: 'happy',
  });
  add(limb('206 152, 252 142, 286 168', [17, 14, 11], { bend: 26, start: 'round' }), 'coralDeep');
  pad.hand('flat', 286, 168, 128, middle, { scale: 1.14 });
  add(limb('146 154, 104 142, 68 170', [18, 15, 11.5], { bend: 26, start: 'round' }), 'coralLight');
  pad.hand('flat', 68, 170, -132, middle, { scale: 1.14, flip: true });

  return { width: 360, height: 270, plane: wide(360, 270, 116), shapes: pad.shapes };
}

/** Geschenk: hält ein Paket mit Schleife hin. */
export function geschenk() {
  const pad = createPad();
  const { add, detail } = pad;
  const skin = SKIN.tan;

  pad.hand('flat', 208, 190, 96, skin, { scale: 1.16 });
  add(limb('148 156, 176 194, 214 188', [16, 14, 10.5], { bend: 22 }), 'goldDark');
  pad.neck([114, 142], [122, 102], 12, skin);
  add(shape('84 136, 112 126 c, 138 134, 158 158, 156 270 c, 66 270 c, 68 160'), 'cream');
  detail(shape('126 129 c, 138 134, 158 158, 156 270 c, 128 270 c, 124 190'), 'creamDeep');
  pad.head(128, 80, {
    scale: 1.22,
    rotate: 8,
    skin,
    hair: 'hijab',
    accent: 'blue',
    accentDeep: 'blueLight',
  });

  // Paket
  const at = (d) => place(d, { x: 238, y: 134, rotate: -6 });
  add(at('M-44 -30L44 -30L44 46L-44 46Z'), 'coral');
  detail(at('M14 -30L44 -30L44 46L14 46Z'), 'coralDeep');
  detail(at('M-9 -30L9 -30L9 46L-9 46Z'), 'gold');
  add(at('M-50 -46L50 -46L50 -26L-50 -26Z'), 'coralLight');
  detail(at('M-9 -46L9 -46L9 -26L-9 -26Z'), 'gold');
  add(at(shape('0 -48, -14 -72, -36 -76, -38 -58, -20 -48')), 'gold');
  add(at(shape('0 -48, 14 -74, 36 -74, 38 -56, 20 -48')), 'goldDeep');
  add(at(circle(0, -50, 8)), 'coralDeep');

  add(limb('86 158, 104 218, 196 192', [19, 16, 11.5], { bend: 30, start: 'round' }), 'white');
  pad.hand('flat', 196, 192, 84, skin, { scale: 1.2 });

  return { width: 310, height: 270, plane: wide(310, 270, 98), shapes: pad.shapes };
}

/** Megafon: ruft den Deal des Tages aus. */
export function megafon() {
  const pad = createPad();
  const { add, detail } = pad;
  const skin = SKIN.brown;

  // Schallwellen
  for (const [i, r] of [20, 38].entries()) {
    const x = 268 + i * 18;
    detail(
      limb(
        [
          [x, 74 - r],
          [x + 10 + i * 4, 70],
          [x, 66 + r],
        ],
        [3.4, 3.4, 3.4],
        {
          bend: 60,
          start: 'round',
          end: 'round',
        },
      ),
      i ? 'gold' : 'coral',
    );
  }

  pad.neck([100, 148], [106, 108], 12, skin);
  add(shape('70 142, 98 132 c, 124 140, 144 164, 142 276 c, 48 276 c, 54 166'), 'coral');
  detail(shape('112 135 c, 124 140, 144 164, 142 276 c, 114 276 c, 110 196'), 'coralDeep');
  pad.head(112, 86, { scale: 1.24, rotate: -8, skin, hair: 'bun' });

  // Megafon
  add(limb('150 92, 176 84', [10, 13]), 'blueDeep');
  add(shape('170 72 c, 236 22 c, 252 122 c, 176 98 c'), 'sky');
  detail(shape('174 86 c, 244 74 c, 252 122 c, 176 98 c'), 'skyDeep');
  add(place(circle(0, 0, 9, 51), { x: 244, y: 72, rotate: -9 }), 'blue');
  detail(place(circle(0, 0, 4.5, 40), { x: 245, y: 72, rotate: -9 }), 'blueDeep');
  add(limb('186 96, 184 122', [5, 5], { end: 'round' }), 'blueDeep');
  pad.hand('fist', 186, 122, 14, skin, { scale: 1.2 });
  add(
    limb('74 164, 104 226, 184 128', [20, 16.5, 11.5], { bend: 30, start: 'round' }),
    'coralLight',
  );

  return { width: 310, height: 276, plane: wide(270, 276, 104), shapes: pad.shapes };
}

/** Nadel: steht lässig an einer riesigen Kartennadel. */
export function nadel() {
  const pad = createPad();
  const { add, detail } = pad;
  const skin = SKIN.dark;

  // Hinterer Arm liegt auf der Nadel, die Hand hängt lässig herunter
  const pin = (d) => place(d, { x: 150, y: 164, scale: 3.72 });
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
  add(circle(238, 256, 35), 'white');

  // Beine, eins lässig vor dem anderen
  add(limb('84 356, 78 374', [8.5, 8.5]), skin[1]);
  pad.shoe(76, 382, 4, { color: 'ink', sole: 'creamDeep' });
  add(limb('104 246, 98 312, 84 362', [26, 18, 12.5], { bend: 34 }), 'blueDeep');
  add(limb('136 362, 140 376', [9, 8.5]), skin[0]);
  pad.shoe(140, 384, 0, { color: 'ink', sole: 'creamDeep' });
  add(limb('104 246, 128 306, 136 368', [28, 20, 13.5], { bend: 34 }), 'blue');

  add(limb('124 144, 176 166, 226 160', [17, 14.5, 11], { bend: 22 }), 'goldDark');
  pad.hand('flat', 226, 160, 104, skin, { scale: 1.15 });
  add(shape('74 136, 102 126 c, 128 134, 144 158, 140 262 c, 68 262 c, 62 200, 60 158'), 'gold');
  detail(shape('114 129 c, 128 134, 144 158, 140 262 c, 114 262 c, 112 190'), 'goldDeep');
  pad.neck([102, 138], [108, 100], 11.8, skin);
  pad.head(112, 76, { scale: 1.16, rotate: 4, skin, hair: 'curly' });
  // Hand in der Hüfte
  add(limb('76 156, 38 204, 84 238', [19, 15.5, 11.5], { bend: 24, start: 'round' }), 'butter');
  pad.hand('fist', 84, 238, 70, skin, { scale: 1.1 });

  return { width: 350, height: 400, shapes: pad.shapes };
}

/** Hilfe: Headset auf, Sprechblase offen. */
export function hilfe() {
  const pad = createPad();
  const { add, detail } = pad;
  const skin = SKIN.light;

  // Sprechblase
  add(
    shape('176 30, 196 14, 262 14, 284 32, 284 74, 264 92, 214 92, 186 114 c, 190 90, 176 76'),
    'coral',
  );
  for (const x of [206, 230, 254]) detail(circle(x, 53, 6), 'white');

  pad.neck([104, 148], [110, 108], 12, skin);
  add(limb('144 164, 184 190, 206 150', [17, 14.5, 11], { bend: 24 }), 'blueDeep');
  pad.hand('flat', 206, 150, 30, skin, { scale: 1.18 });
  add(shape('74 142, 102 132 c, 128 140, 148 164, 146 276 c, 54 276 c, 58 166'), 'sky');
  detail(shape('116 135 c, 128 140, 148 164, 146 276 c, 118 276 c, 114 196'), 'skyDeep');
  pad.head(116, 86, { scale: 1.24, rotate: 2, skin, hair: 'short', hairColor: 'hairGrey' });
  // Headset
  add(limb('84 88, 78 40, 116 26, 148 50', [4.4, 4.4, 4.4, 3.4], { bend: 34 }), 'ink');
  add(circle(94, 90, 13, 17, -6), 'ink');
  detail(circle(94, 90, 6.5, 10, -6), 'gold');
  detail(limb('98 104, 112 122, 138 114', [2.6, 2.6, 2.6], { bend: 16, end: 'round' }), 'ink');
  detail(circle(140, 113, 5), 'ink');
  add(limb('80 164, 74 226, 128 238', [19, 16, 11.5], { bend: 28, start: 'round' }), 'skyLight');
  pad.hand('flat', 128, 238, 78, skin, { scale: 1.16 });

  return { width: 300, height: 276, plane: wide(250, 276, 104), shapes: pad.shapes };
}

/**
 * Der Kiepenkerl schaut über eine Kante, z. B. ein Ticket. Die Kante liegt bei y = 134, der Rest
 * verschwindet dahinter. Die Finger davor sind eine eigene Zeichnung (`griff`).
 */
export function lugt() {
  const pad = createPad();
  const { add, detail } = pad;
  const skin = SKIN.tan;

  // Kiepe auf dem Rücken: Baguette, Yogamatte, Pinsel
  add(limb('64 150, 38 22', [12, 11], { end: 'round' }), 'bread');
  for (const [x, y] of [
    [41, 40],
    [45, 60],
    [49, 80],
  ]) {
    detail(bar([x - 7, y + 2], [x + 7, y - 6], 1.8), 'breadDeep');
  }
  add(limb('90 150, 80 38', [18, 18]), 'sky');
  add(circle(80, 38, 18, 7.5, -5), 'skyDeep');
  detail(circle(81, 38, 8.5, 3.4, -5), 'sky');
  add(limb('114 150, 122 62', [3.8, 3.8]), 'ink');
  add(limb('121 74, 122.4 58', [6.4, 7]), 'goldDeep');
  add(shape('114 60 c, 113 44, 124 20 c, 134 45, 130 61 c'), 'blue');
  add(shape('14 106 c, 150 118 c, 146 180 c, 26 180 c'), 'basket');
  add(bar([10, 105], [152, 118], 8.5), 'basketLight');

  // Jacke, Halstuch, Kopf mit Kappe
  add(shape('112 134, 150 116 c, 186 116 c, 220 134, 232 180 c, 98 180 c'), 'coral');
  detail(shape('190 117 c, 220 134, 232 180 c, 194 180 c'), 'coralDeep');
  pad.neck([164, 128], [172, 92], 14, skin);
  add(shape('144 120 c, 166 108, 194 117 c, 186 134, 164 139'), 'cream');
  add(shape('180 128 c, 200 138, 204 158 c, 184 150'), 'creamDeep');
  pad.head(182, 72, { scale: 1.24, rotate: 4, skin, hair: 'cap', accent: 'ink' });

  return { width: 300, height: 134, shapes: pad.shapes };
}

/** Finger beider Hände, die eine Kante von hinten festhalten. Die Kante liegt bei y = 0. */
export function griff() {
  const pad = createPad();
  const [skin, shade] = SKIN.tan;
  for (const [x, lean] of [
    [40, 1],
    [222, -1],
  ]) {
    for (const [index, length] of [15, 19, 18, 13].entries()) {
      const at = x + index * 13;
      pad.add(bar([at, -4], [at + lean * 2, length], 6.1), skin);
      pad.detail(bar([at + 6.5, -3], [at + 6.5 + lean * 1.4, 7], 0.7), shade);
    }
  }
  return { width: 300, height: 26, shapes: pad.shapes };
}

/** Hand, die auf etwas tippt. Die Fingerspitze liegt bei (10, 8). */
export function zeig() {
  const pad = createPad();
  const { add, detail } = pad;
  const skin = SKIN.tan;
  const hand = (d) => place(d, { x: 52, y: 73, rotate: -30, scale: 1.4 });
  add(limb('98 156, 58 86', [21, 17]), 'coral');
  detail(limb('106 151, 67 81', [11, 8]), 'coralDeep');
  add(hand(bar([-7, -2], [-19, -17], 4.4)), skin[1]);
  pad.hand('point', 52, 73, -30, skin, { scale: 1.4 });
  for (const [from, to] of [
    [
      [11, -23],
      [5, -20],
    ],
    [
      [17.5, -14.5],
      [10, -12],
    ],
    [
      [16.5, -4.5],
      [10, -3.5],
    ],
  ]) {
    detail(hand(bar(from, to, 0.9)), skin[1]);
  }
  return { width: 112, height: 150, shapes: pad.shapes };
}

/** Post: hält einen offenen Brief hoch, darin der Code aus der E-Mail. */
export function post() {
  const pad = createPad();
  const { add, detail } = pad;
  const skin = SKIN.brown;

  // Hinterer Arm stützt den Brief
  add(limb('150 158, 204 222, 262 206', [16, 14, 10.5], { bend: 24 }), 'blueDeep');
  pad.neck([112, 142], [120, 102], 12, skin);
  add(shape('82 138, 110 128 c, 138 136, 158 160, 156 270 c, 64 270 c, 66 162'), 'blue');
  detail(shape('124 131 c, 138 136, 158 160, 156 270 c, 128 270 c, 124 192'), 'blueDeep');
  pad.head(126, 80, { scale: 1.22, rotate: 6, skin, hair: 'bun' });

  // Umschlag mit offener Klappe, darin der Briefbogen
  const at = (d) => place(d, { x: 230, y: 146, rotate: 7 });
  add(at('M-64 -32L0 -92L64 -32Z'), 'coralDeep');
  add(at('M-50 -78L50 -78L50 24L-50 24Z'), 'white');
  for (const [i, x] of [-33, -20, -7, 7, 20, 33].entries()) {
    detail(at(bar([x, -58], [x, -46], 3.4)), i < 3 ? 'ink' : 'blue');
  }
  detail(at(bar([-36, -30], [26, -30], 3)), 'creamDeep');
  add(at('M-64 -32L0 18L64 -32L64 52L-64 52Z'), 'coral');
  detail(at('M-64 52L0 6L64 52Z'), 'coralLight');

  pad.hand('fist', 270, 200, -62, skin, { scale: 1.16 });
  add(limb('84 160, 100 226, 166 194', [19, 16, 11.5], { bend: 30, start: 'round' }), 'blueLight');
  pad.hand('fist', 170, 192, 66, skin, { scale: 1.2 });

  return { width: 310, height: 270, plane: wide(310, 270, 98), shapes: pad.shapes };
}
