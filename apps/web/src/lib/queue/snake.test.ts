import { describe, expect, it } from 'vitest';
import { steadyRandom } from './random';
import {
  advance,
  queueLength,
  resize,
  ROUND_SECONDS,
  squareOf,
  startRound,
  strolling,
  type Happening,
  type World,
} from './snake';

const FIGURES = ['a', 'b', 'c'];
const FRAME = 1 / 60;
const phone = squareOf(300, 230);
const computer = squareOf(520, 340);

const walkers = ({ lead, followers, others }: World) => [lead, ...followers, ...others];
const apart = (a: { x: number; y: number }, b: { x: number; y: number }) =>
  Math.hypot(a.x - b.x, a.y - b.y);

/** Eine Runde, in der sonst niemand auf dem Platz ist. Alle dahinter stehen schon in der Schlange. */
function alone(queue: number, square = computer): World {
  const world = strolling(square, 'ich', FIGURES);
  startRound(world, steadyRandom(1));
  const [x, y] = [square.width / 2, square.height / 2];
  Object.assign(world.lead, { x, y });
  world.heading = 0;
  world.others = [];
  world.trail = [
    { x: x - 1000, y, at: world.travelled - 1000 },
    { x, y, at: world.travelled },
  ];
  world.followers = Array.from({ length: queue }, (_, index) => ({
    ...world.lead,
    figure: String(index),
    x: x - (index + 1) * square.size * 0.36,
    dash: null,
  }));
  return world;
}

/** Lässt eine Runde bis zum Schluss laufen, gelenkt wird mit `drive`. */
function playRound(world: World, seed: number, drive: (world: World, frame: number) => void) {
  const random = steadyRandom(seed);
  startRound(world, random);
  const happenings: Happening[] = [];
  let frames = 0;
  while (world.mode === 'round' && frames < 60 * (ROUND_SECONDS + 5)) {
    drive(world, frames);
    happenings.push(...advance(world, FRAME, FIGURES, random));
    frames += 1;
  }
  return { happenings, seconds: frames * FRAME };
}

describe('Schlange vor dem Spiel', () => {
  it('ist gleich zu sehen, läuft um die Mitte und bleibt dann unten stehen', () => {
    for (const square of [phone, computer]) {
      const world = strolling(square, 'ich', FIGURES);
      const visible = world.followers.filter(({ x }) => x > 0 && x < square.width);
      expect(world.mode).toBe('stroll');
      expect(visible.length).toBeGreaterThan(8);
      for (let frame = 0; frame < 60 * 10; frame++) advance(world, FRAME, FIGURES);
      expect(world.mode).toBe('rest');
      expect(world.lead.y).toBeGreaterThan(square.height * 0.6);
      expect(walkers(world).every(({ moving }) => !moving)).toBe(true);
    }
  });

  it('steht auf Wunsch schon', () => {
    expect(strolling(computer, 'ich', FIGURES, { arrived: true }).mode).toBe('rest');
  });
});

describe('Runde', () => {
  it('beginnt allein, mit Leuten zum Einsammeln auf dem Platz', () => {
    const world = strolling(computer, 'ich', FIGURES);
    startRound(world, steadyRandom(3));
    expect(queueLength(world)).toBe(1);
    expect(world.lead.figure).toBe('ich');
    expect(world.others.filter(({ leaving }) => !leaving).length).toBeGreaterThanOrEqual(6);
  });

  it('dauert genau so lange wie angesagt und zählt die längste Schlange', () => {
    const world = strolling(computer, 'ich', FIGURES);
    let longest = 1;
    const { happenings, seconds } = playRound(world, 5, (current) => {
      longest = Math.max(longest, queueLength(current));
      const next = current.others.find(({ calm, leaving, goal }) => calm <= 0 && !leaving && !goal);
      if (next) current.aim = { kind: 'point', x: next.x, y: next.y, there: false };
    });
    expect(seconds).toBeCloseTo(ROUND_SECONDS, 0);
    expect(happenings.filter(({ kind }) => kind === 'over')).toHaveLength(1);
    expect(happenings.filter(({ kind }) => kind === 'joined').length).toBeGreaterThan(8);
    expect(world.longest).toBe(longest);
    expect(world.longest).toBeGreaterThanOrEqual(queueLength(world));
  });

  it('bleibt mit jeder Lenkung auf dem Platz', () => {
    for (const [seed, square] of [phone, computer, phone, computer].entries()) {
      const steering = steadyRandom(seed + 11);
      const world = strolling(square, 'ich', FIGURES);
      playRound(world, seed + 1, (current, frame) => {
        if (frame % 17 === 0) current.aim = { kind: 'heading', angle: steering() * 2 * Math.PI };
        const { x, y } = current.lead;
        expect(x).toBeGreaterThanOrEqual(square.left - 0.001);
        expect(x).toBeLessThanOrEqual(square.right + 0.001);
        expect(y).toBeGreaterThanOrEqual(square.top - 0.001);
        expect(y).toBeLessThanOrEqual(square.bottom + 0.001);
      });
    }
  });

  it('läuft an der Wand entlang weiter und bleibt nicht hängen', () => {
    const world = alone(0);
    world.aim = { kind: 'heading', angle: 0 };
    for (let frame = 0; frame < 60 * 3; frame++) {
      const before = { x: world.lead.x, y: world.lead.y };
      advance(world, FRAME, []);
      expect(apart(before, world.lead)).toBeGreaterThan(0);
    }
    expect(world.lead.y).not.toBeCloseTo(computer.height / 2, 0);
  });
});

describe('Mitkommen und weglaufen', () => {
  it('stellt sich ganz hinten an, im gleichen Abstand wie alle', () => {
    const world = alone(4);
    const { x, y } = world.lead;
    world.others = [
      {
        ...world.lead,
        figure: 'neu',
        x: x + computer.size * 0.5,
        y,
        goal: null,
        pace: 1,
        calm: 0,
        leaving: false,
      },
    ];
    const happenings: Happening[] = [];
    for (let frame = 0; frame < 50; frame++) happenings.push(...advance(world, FRAME, []));
    expect(happenings).toEqual([{ kind: 'joined' }]);
    expect(world.followers.map(({ figure }) => figure)).toEqual(['0', '1', '2', '3', 'neu']);
    expect(world.followers.at(-1)?.dash).toBeNull();
    const queue = [world.lead, ...world.followers];
    for (const [index, walker] of queue.slice(1).entries()) {
      expect(apart(walker, queue[index] ?? walker) / computer.size).toBeCloseTo(0.36, 1);
    }
  });

  it('verliert beim Drängeln alle ab der Stelle, kurz darauf kann man sie wieder einsammeln', () => {
    const world = alone(9);
    // Der Sechste steht genau im Weg.
    const sixth = world.followers[5];
    if (!sixth) throw new Error('fehlt');
    Object.assign(world.lead, { x: sixth.x, y: sixth.y });
    const [bumped] = advance(world, 0.001, [], steadyRandom(2));
    expect(bumped).toMatchObject({ kind: 'bumped', lost: 4, who: { figure: '5' } });
    expect(queueLength(world)).toBe(6);
    expect(world.others).toHaveLength(4);
    expect(world.others.every(({ calm }) => calm > 0)).toBe(true);
    // Weit weg von allen, sonst rempelt sie gleich noch einmal.
    world.followers = [];
    Object.assign(world.lead, { x: computer.left, y: computer.top });
    for (let frame = 0; frame < 58; frame++) advance(world, FRAME, []);
    const free = world.others.filter(({ calm }) => calm === 0);
    expect(free.length + queueLength(world) - 1).toBe(4);
  });

  it('nimmt niemanden mit, der gerade weggerannt ist oder geht', () => {
    const world = alone(0);
    const near = { ...world.lead, goal: null, pace: 0 };
    world.others = [
      { ...near, figure: 'erschrocken', calm: 0.5, leaving: false },
      { ...near, figure: 'geht', goal: { x: -100, y: 0 }, calm: 0, leaving: true },
    ];
    expect(advance(world, FRAME, [])).toEqual([]);
    expect(queueLength(world)).toBe(1);
  });
});

describe('Andere Größe', () => {
  it('rückt alle mit und behält die Schlange', () => {
    const world = alone(6);
    advance(world, FRAME, []);
    const before = world.lead.x / computer.width;
    resize(world, phone);
    expect(world.lead.x / phone.width).toBeCloseTo(before);
    for (let frame = 0; frame < 60; frame++) advance(world, FRAME, []);
    expect(queueLength(world)).toBe(7);
    for (const { x, y } of [world.lead, ...world.followers]) {
      expect(x).toBeGreaterThan(-1);
      expect(x).toBeLessThan(phone.width + 1);
      expect(y).toBeLessThan(phone.height + 1);
    }
  });
});
