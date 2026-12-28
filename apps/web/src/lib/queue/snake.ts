import type { Point } from './stamp';

/**
 * Minispiel im Schaufenster: „Schlange“ mit richtigen Leuten. Die eigene Figur läuft über einen
 * Platz, und wem sie begegnet, der stellt sich hinten an. Läuft sie durch ihre eigene Schlange,
 * rennen alle dahinter weg. Nach einer halben Minute zählt die längste Schlange der Runde.
 *
 * Hier steht nur, wer wann wo ist, in Pixeln und Sekunden. Gezeichnet wird in `painter.ts`, gelenkt
 * in `snake-game.ts`. Längen und Tempo hängen an der Größe der Leute, so spielt es sich am Handy
 * genauso wie am Computer.
 */

/** So lange dauert eine Runde. */
export const ROUND_SECONDS = 30;

/** Abstand in der Schlange. */
const GAP = 0.36;
/** Kleinster Bogen, den man laufen kann. */
const BEND = 0.3;
/** So nah muss man jemandem kommen, damit er mitgeht. */
const REACH = 0.42;
/** So nah heißt: mitten durch die eigene Schlange. */
const BUMP = 0.17;
/** Die Ersten hinter einem kann man nicht treffen, so eng ist kein Bogen. */
const SAFE = 3;
/** Tempo je Sekunde. `first` und `last` gelten für die eigene Figur am Anfang und Ende der Runde. */
const PACE = {
  first: 1.75,
  last: 2.35,
  stroll: 1.15,
  arrive: 1.5,
  scatter: 3,
  leave: 4,
  dash: 5.5,
} as const;
/** Nach dem Wegrennen will erst einmal niemand wieder mitkommen. */
const CALM_SECONDS = 0.9;
/** So viele stehen zu Beginn auf dem Platz, mit langer Schlange werden es ein paar mehr. */
const LOOSE = { first: 8, most: 11, every: 8 } as const;
/** Gerechnet wird in gleichen Schritten, damit es auf jedem Bildschirm gleich läuft. */
const STEP = 1 / 60;

/** Der Platz im Schaufenster. Die Ränder gelten für die Füße, `size` ist die Größe der Leute. */
export interface Square {
  width: number;
  height: number;
  size: number;
  left: number;
  right: number;
  top: number;
  bottom: number;
}

export function squareOf(width: number, height: number): Square {
  const size = Math.min(72, Math.max(40, Math.sqrt(width * height) * 0.172));
  return {
    width,
    height,
    size,
    left: size * 0.26,
    right: width - size * 0.26,
    // Oben ist Platz für Köpfe und Hüte.
    top: size * 1.12,
    bottom: height - size * 0.12,
  };
}

export interface Walker extends Point {
  figure: string;
  /** Schaut nach links. */
  left: boolean;
  /** Gelaufene Pixel, daraus folgt die Stellung der Beine. */
  walked: number;
  moving: boolean;
  /** Höhe über dem Boden beim Hüpfen. */
  lift: number;
}

/** Steht in der Schlange. `dash` ist der Weg, der noch bis zum Platz am Ende fehlt. */
interface Follower extends Walker {
  dash: (Point & { length: number }) | null;
}

/** Steht auf dem Platz herum, kommt gerade an oder geht. */
interface Other extends Walker {
  goal: Point | null;
  pace: number;
  /** So viele Sekunden kommt die Person noch nicht mit. */
  calm: number;
  leaving: boolean;
}

/** Wohin es geht: nirgends hin (geradeaus), in eine Richtung, zu einem Punkt oder von selbst im Kreis. */
export type Aim =
  | null
  | { kind: 'heading'; angle: number }
  | { kind: 'point'; x: number; y: number; there: boolean }
  | { kind: 'ring' };

export type Happening =
  /** Jemand ist mitgekommen. */
  | { kind: 'joined' }
  /** Durch die eigene Schlange gelaufen, `who` war als Erstes dran. */
  | { kind: 'bumped'; who: Walker; lost: number }
  | { kind: 'over' };

export interface World {
  square: Square;
  /** `stroll` läuft von selbst, `rest` steht, danach kommen die Runde und ihr Ende. */
  mode: 'stroll' | 'rest' | 'round' | 'over';
  /** Sekunden, die in der Runde noch bleiben. */
  clock: number;
  /** So lang war die Schlange in dieser Runde höchstens, einen selbst mitgezählt. */
  longest: number;
  lead: Walker;
  /** Richtung der eigenen Figur, in Radiant. */
  heading: number;
  aim: Aim;
  followers: Follower[];
  others: Other[];
  /** Weg der eigenen Figur, darauf läuft die Schlange. `at` zählt die Pixel vom Anfang an. */
  trail: (Point & { at: number })[];
  travelled: number;
}

const clamp = (value: number, least: number, most: number) =>
  Math.min(most, Math.max(least, value));
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
/** Drehung von −π bis π. */
const shortest = (angle: number) => Math.atan2(Math.sin(angle), Math.cos(angle));
const isInside = ({ left, right, top, bottom }: Square, { x, y }: Point) =>
  x >= left && x <= right && y >= top && y <= bottom;
const intoSquare = ({ left, right, top, bottom }: Square, { x, y }: Point): Point => ({
  x: clamp(x, left, right),
  y: clamp(y, top, bottom),
});

const standing = (figure: string, { x, y }: Point): Walker => ({
  figure,
  x,
  y,
  left: false,
  walked: 0,
  moving: false,
  lift: 0,
});

/** Nur die Person, ohne das, was sie gerade vorhat. */
const person = ({ figure, x, y, left, walked, moving }: Walker): Walker => ({
  figure,
  x,
  y,
  left,
  walked,
  moving,
  lift: 0,
});

/** So lang ist die Schlange, einen selbst mitgezählt. */
export const queueLength = ({ followers }: World): number => followers.length + 1;

/** Setzt jemanden um und merkt sich, wohin die Person dabei schaut. */
function walk(walker: Walker, to: Point): void {
  const [dx, dy] = [to.x - walker.x, to.y - walker.y];
  const way = Math.hypot(dx, dy);
  walker.moving = way > 0.01;
  if (!walker.moving) return;
  // Wer fast senkrecht läuft, behält die Blickrichtung, sonst zappelt sie.
  if (Math.abs(dx) > way * 0.3) walker.left = dx < 0;
  walker.walked += way;
  walker.x = to.x;
  walker.y = to.y;
}

// --- Die eigene Figur ---------------------------------------------------------

/** Punkt auf dem Rundweg um die Mitte des Platzes, `angle` 0 ist rechts, es geht im Uhrzeigersinn. */
function ringPoint({ left, right, top, bottom }: Square, angle: number): Point {
  const round = (value: number) => Math.sign(value) * Math.abs(value) ** 0.5;
  return {
    x: (left + right) / 2 + (round(Math.cos(angle)) * (right - left)) / 2,
    y: (top + bottom) / 2 + (round(Math.sin(angle)) * (bottom - top)) / 2,
  };
}

/** In welche Richtung es gehen soll, `null` heißt geradeaus. */
function wantedHeading({ aim, lead, square }: World): number | null {
  if (!aim) return null;
  if (aim.kind === 'heading') return aim.angle;
  if (aim.kind === 'ring') {
    const { left, right, top, bottom } = square;
    const now = Math.atan2(
      (lead.y - (top + bottom) / 2) / (bottom - top),
      (lead.x - (left + right) / 2) / (right - left),
    );
    const next = ringPoint(square, now + 0.4);
    return Math.atan2(next.y - lead.y, next.x - lead.x);
  }
  // Am Ziel läuft sie erst ein Stück weiter und kommt dann im Bogen zurück.
  const away = distance(aim, lead);
  if (away < square.size * 0.3) aim.there = true;
  else if (away > square.size) aim.there = false;
  return aim.there ? null : Math.atan2(aim.y - lead.y, aim.x - lead.x);
}

function turn(world: World, way: number): void {
  const wanted = wantedHeading(world);
  if (wanted === null) return;
  const { heading, lead, square } = world;
  const bend = BEND * square.size;
  let angle = shortest(wanted - heading);
  // Eine Kehrtwende braucht Platz. Steht auf der einen Seite die Wand, geht es andersherum.
  const hasRoom = (side: number) =>
    isInside(square, {
      x: lead.x - Math.sin(heading) * side * 2 * bend,
      y: lead.y + Math.cos(heading) * side * 2 * bend,
    });
  const side = Math.sign(angle);
  if (Math.abs(angle) > 1.9 && !hasRoom(side) && hasRoom(-side)) angle -= side * 2 * Math.PI;
  world.heading = shortest(heading + clamp(angle, -way / bend, way / bend));
}

/** An der Wand geht es an ihr entlang weiter, im Zweifel dorthin, wo mehr Platz ist. */
const alongWall = (slope: number, at: number, least: number, most: number): boolean =>
  Math.abs(slope) > 0.1 ? slope > 0 : at < (least + most) / 2;

function run(world: World, way: number): void {
  const { lead, square, trail } = world;
  turn(world, way);
  const to = {
    x: lead.x + Math.cos(world.heading) * way,
    y: lead.y + Math.sin(world.heading) * way,
  };
  // Beim Spazieren kommt sie von draußen herein, da gibt es keine Wand.
  const next = world.mode === 'stroll' ? to : intoSquare(square, to);
  if (next.x !== to.x) {
    const down = alongWall(Math.sin(world.heading), lead.y, square.top, square.bottom);
    world.heading = down ? Math.PI / 2 : -Math.PI / 2;
  }
  if (next.y !== to.y) {
    const right = alongWall(Math.cos(world.heading), lead.x, square.left, square.right);
    world.heading = right ? 0 : Math.PI;
  }
  if ((next.x !== to.x || next.y !== to.y) && world.aim?.kind === 'heading') {
    world.aim = { kind: 'heading', angle: world.heading };
  }
  world.travelled += distance(lead, next);
  walk(lead, next);
  trail.push({ x: lead.x, y: lead.y, at: world.travelled });
  const oldest = world.travelled - (world.followers.length + 3) * GAP * square.size;
  while ((trail[1]?.at ?? Infinity) < oldest) trail.shift();
}

// --- Die Schlange -------------------------------------------------------------

/** Stellen auf dem Weg, eine je Platz in der Schlange. */
function spots({ trail, travelled, square }: World, count: number): Point[] {
  let index = trail.length - 1;
  return Array.from({ length: count }, (_, place) => {
    const at = travelled - (place + 1) * GAP * square.size;
    while (index > 1 && (trail[index - 1]?.at ?? 0) > at) index -= 1;
    const [from, to] = [trail[index - 1], trail[index]];
    if (!from || !to) return { x: trail[0]?.x ?? 0, y: trail[0]?.y ?? 0 };
    const part = to.at > from.at ? clamp((at - from.at) / (to.at - from.at), 0, 1) : 0;
    return { x: from.x + (to.x - from.x) * part, y: from.y + (to.y - from.y) * part };
  });
}

function follow(world: World, seconds: number): void {
  const { followers, square } = world;
  const places = spots(world, followers.length);
  followers.forEach((follower, index) => {
    const spot = places[index];
    if (!spot) return;
    const { dash } = follower;
    follower.lift = 0;
    if (dash) {
      // Wer eben mitkommt, rennt mit einem Hüpfer ans Ende.
      const rest = Math.hypot(dash.x, dash.y);
      const part = (Math.max(PACE.dash * square.size, rest * 4) * seconds) / Math.max(rest, 0.01);
      if (part >= 1) follower.dash = null;
      else {
        dash.x *= 1 - part;
        dash.y *= 1 - part;
        follower.lift = Math.sin(Math.PI * (1 - rest / dash.length)) * 0.35 * square.size;
      }
    }
    walk(follower, {
      x: spot.x + (follower.dash?.x ?? 0),
      y: spot.y + (follower.dash?.y ?? 0),
    });
  });
}

/** Wem man begegnet, der stellt sich hinten an. */
function collect(world: World, happenings: Happening[]): void {
  const { lead, square, others, followers } = world;
  const reach = REACH * square.size;
  for (const other of others.filter(({ calm, leaving }) => calm <= 0 && !leaving)) {
    // Von oben gesehen stehen alle etwas flacher, deshalb zählt der Abstand nach oben mehr.
    if (Math.hypot(other.x - lead.x, (other.y - lead.y) * 1.2) > reach) continue;
    others.splice(others.indexOf(other), 1);
    const end = spots(world, followers.length + 1).at(-1) ?? lead;
    const [x, y] = [other.x - end.x, other.y - end.y];
    followers.push({ ...person(other), dash: { x, y, length: Math.max(1, Math.hypot(x, y)) } });
    happenings.push({ kind: 'joined' });
  }
}

/** Mitten durch die eigene Schlange: Alle dahinter rennen weg und stehen danach wieder herum. */
function bump(world: World, random: () => number, happenings: Happening[]): void {
  const { lead, square, followers, others } = world;
  const hit = followers.findIndex(
    (follower, index) =>
      index >= SAFE && !follower.dash && distance(follower, lead) < BUMP * square.size,
  );
  const who = followers[hit];
  if (!who) return;
  const lost = followers.splice(hit);
  others.push(...lost.map((walker) => scattered(world, walker, random)));
  happenings.push({ kind: 'bumped', who, lost: lost.length });
}

// --- Alle anderen auf dem Platz -----------------------------------------------

function scattered({ square }: World, walker: Walker, random: () => number): Other {
  const angle = random() * 2 * Math.PI;
  const way = (0.9 + random() * 1.3) * square.size;
  return {
    ...person(walker),
    goal: intoSquare(square, {
      x: walker.x + Math.cos(angle) * way,
      y: walker.y + Math.sin(angle) * way,
    }),
    pace: PACE.scatter,
    calm: CALM_SECONDS,
    leaving: false,
  };
}

/** Geht auf dem kürzesten Weg aus dem Bild. */
function leaving({ square }: World, walker: Walker): Other {
  const { width, height, size } = square;
  const goals: Point[] = [
    { x: -size * 0.5, y: walker.y },
    { x: width + size * 0.5, y: walker.y },
    { x: walker.x, y: height + size * 1.2 },
  ];
  const [goal = null] = goals.sort((a, b) => distance(a, walker) - distance(b, walker));
  return { ...person(walker), goal, pace: PACE.leave, calm: 0, leaving: true };
}

/** Ein freier Fleck auf dem Platz, möglichst weg von der Schlange und den anderen. */
function freeSpot({ square, lead, followers, others }: World, random: () => number): Point {
  const { left, right, top, bottom, size } = square;
  let best: Point & { room: number } = { x: left, y: top, room: -1 };
  for (let attempt = 0; attempt < 12; attempt++) {
    const point = { x: left + random() * (right - left), y: top + random() * (bottom - top) };
    const room = Math.min(
      distance(point, lead) / 1.6,
      ...followers.map((follower) => distance(point, follower) / 0.6),
      ...others.map((other) => distance(point, other.goal ?? other) / 0.9),
    );
    if (room > best.room) best = { ...point, room };
    if (room > size) break;
  }
  return { x: best.x, y: best.y };
}

/** Jemand Neues kommt von der Seite auf den Platz. */
function arriving(world: World, figure: string, random: () => number): Other {
  const { width, size } = world.square;
  const goal = freeSpot(world, random);
  const from = { x: random() < 0.5 ? -size * 0.4 : width + size * 0.4, y: goal.y };
  return { ...standing(figure, from), goal, pace: PACE.arrive, calm: 0, leaving: false };
}

function wander(world: World, seconds: number): void {
  const { square, others } = world;
  for (const other of others) {
    other.calm = Math.max(0, other.calm - seconds);
    if (!other.goal) {
      other.moving = false;
      continue;
    }
    const rest = distance(other, other.goal);
    const part = rest > 0 ? (other.pace * square.size * seconds) / rest : 1;
    if (part >= 1) {
      walk(other, other.goal);
      other.goal = null;
      continue;
    }
    walk(other, {
      x: other.x + (other.goal.x - other.x) * part,
      y: other.y + (other.goal.y - other.y) * part,
    });
  }
  world.others = others.filter((other) => !(other.leaving && !other.goal));
}

/** Füllt den Platz auf, damit immer jemand zum Mitnehmen da ist. */
function refill(world: World, figures: readonly string[], random: () => number): void {
  const wanted = Math.min(
    LOOSE.most,
    LOOSE.first + Math.floor(world.followers.length / LOOSE.every),
  );
  const loose = world.others.filter((other) => !other.leaving).length;
  for (let missing = wanted - loose; missing > 0; missing--) {
    const figure = figures[Math.floor(random() * figures.length)];
    if (figure) world.others.push(arriving(world, figure, random));
  }
}

// --- Ablauf -------------------------------------------------------------------

/**
 * Bevor jemand spielt: Eine lange Schlange läuft im Bogen um die Mitte des Platzes, dort steht der
 * Knopf. Vorn läuft die eigene Figur. `ahead` rechnet so weit vor, dass gleich alle zu sehen sind.
 */
export function strolling(
  square: Square,
  own: string,
  figures: readonly string[],
  { arrived = false }: { arrived?: boolean } = {},
): World {
  const { left, top, size } = square;
  const start = { x: left - size, y: top };
  const longest = square.width * 1.6 + square.height;
  const world: World = {
    square,
    mode: 'stroll',
    clock: ROUND_SECONDS,
    longest: 1,
    lead: standing(own, start),
    heading: 0,
    aim: { kind: 'ring' },
    // Hinter ihr stehen alle noch draußen.
    followers: Array.from({ length: Math.ceil(longest / (GAP * size)) }, (_, index) => ({
      ...standing(figures[index % figures.length] ?? own, start),
      dash: null,
    })),
    others: [],
    trail: [
      { x: start.x - longest, y: start.y, at: -longest },
      { x: start.x, y: start.y, at: 0 },
    ],
    travelled: 0,
  };
  const isAlmostThere = () =>
    arrived
      ? world.mode === 'rest'
      : world.lead.y > square.height * 0.6 && world.lead.x < square.right - size;
  for (let step = 0; step < 5000 && !isAlmostThere(); step++) advance(world, STEP, figures);
  return world;
}

/** Los geht’s: Die Schlange löst sich auf. Ein paar bleiben auf dem Platz, die anderen gehen. */
export function startRound(world: World, random: () => number = Math.random): void {
  const people: Walker[] = [...world.followers, ...world.others];
  const visible = people.filter(({ x }) => x > 0 && x < world.square.width);
  const every = Math.max(1, Math.floor(visible.length / LOOSE.first));
  const staying = new Set(
    visible.filter((_, index) => index % every === every - 1).slice(0, LOOSE.first),
  );
  world.mode = 'round';
  world.clock = ROUND_SECONDS;
  world.longest = 1;
  world.aim = null;
  world.followers = [];
  world.others = [];
  world.trail = [{ x: world.lead.x, y: world.lead.y, at: world.travelled }];
  for (const walker of visible) {
    world.others.push(
      staying.has(walker)
        ? {
            ...person(walker),
            goal: freeSpot(world, random),
            pace: PACE.scatter,
            calm: CALM_SECONDS,
            leaving: false,
          }
        : leaving(world, walker),
    );
  }
}

function step(
  world: World,
  seconds: number,
  figures: readonly string[],
  random: () => number,
  happenings: Happening[],
): void {
  const { square } = world;
  if (world.mode === 'stroll') {
    run(world, PACE.stroll * square.size * seconds);
    follow(world, seconds);
    // Unten in der Mitte bleiben alle stehen.
    if (world.lead.y > square.height * 0.6 && world.lead.x < square.width * 0.46) {
      world.mode = 'rest';
      for (const walker of [world.lead, ...world.followers]) walker.moving = false;
    }
    return;
  }
  if (world.mode === 'rest') return;
  if (world.mode === 'over') {
    // Wer noch unterwegs ist, kommt an.
    follow(world, seconds);
    wander(world, seconds);
    return;
  }
  world.clock = Math.max(0, world.clock - seconds);
  const progress = 1 - world.clock / ROUND_SECONDS;
  run(world, (PACE.first + (PACE.last - PACE.first) * progress) * square.size * seconds);
  follow(world, seconds);
  wander(world, seconds);
  bump(world, random, happenings);
  collect(world, happenings);
  world.longest = Math.max(world.longest, queueLength(world));
  refill(world, figures, random);
  if (world.clock > 0) return;
  world.mode = 'over';
  world.lead.moving = false;
  happenings.push({ kind: 'over' });
}

/** Eine Zeitspanne weiter. Ändert `world` und meldet, was dabei passiert ist. */
export function advance(
  world: World,
  seconds: number,
  figures: readonly string[],
  random: () => number = Math.random,
): Happening[] {
  const happenings: Happening[] = [];
  for (let rest = Math.min(seconds, 0.1); rest > 1e-6; rest -= STEP) {
    step(world, Math.min(STEP, rest), figures, random, happenings);
  }
  return happenings;
}

/** Das Fenster ist jetzt anders groß: Alle rücken mit. */
export function resize(world: World, square: Square): void {
  const { width, height } = world.square;
  world.square = square;
  const goals = world.others.flatMap(({ goal }) => goal ?? []);
  const aims = world.aim?.kind === 'point' ? [world.aim] : [];
  const everyone = [world.lead, ...world.followers, ...world.others];
  for (const point of [...everyone, ...goals, ...aims, ...world.trail]) {
    point.x *= square.width / width;
    point.y *= square.height / height;
  }
  // Der Weg ist jetzt anders lang.
  world.trail.reduceRight((after, point) => {
    point.at = after.at - distance(after, point);
    return point;
  });
}
