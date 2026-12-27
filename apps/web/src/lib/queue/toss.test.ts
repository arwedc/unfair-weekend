import { describe, expect, it } from 'vitest';
import { arc, fly, helped, tumble, type Flight, type Room } from './toss';

const RIM = { x: 260, y: 150 };
const REACH = 60;

describe('arc', () => {
  it('kommt genau am Ziel an und steigt nur bis zum höchsten Punkt', () => {
    for (const from of [
      { x: 40, y: 80 },
      { x: 90, y: 260 },
    ]) {
      const { flight, seconds } = arc(from, RIM, 50);
      const end = fly(flight, seconds);
      expect(end.x).toBeCloseTo(RIM.x, 6);
      expect(end.y).toBeCloseTo(RIM.y, 6);
      const heights = Array.from({ length: 101 }, (_, i) => fly(flight, (seconds * i) / 100).y);
      expect(Math.min(...heights)).toBeGreaterThan(49);
      expect(Math.min(...heights)).toBeLessThan(52);
    }
  });

  it('bleibt endlich, wenn Start und Ziel gleich sind', () => {
    expect(Object.values(arc(RIM, RIM, RIM.y).flight).every(Number.isFinite)).toBe(true);
  });
});

describe('helped', () => {
  const thrown = (vx: number, vy: number): Flight => ({ x: 60, y: 160, vx, vy });

  it('rückt einen fast passenden Wurf zurecht', () => {
    const exact = arc({ x: 60, y: 160 }, RIM, 60).flight;
    const hit = helped({ ...exact, vx: exact.vx * 1.2 }, RIM, REACH);
    expect(hit).not.toBeNull();
    const end = fly(hit!.flight, hit!.seconds);
    expect(end.x).toBeCloseTo(RIM.x, 6);
    expect(end.y).toBeCloseTo(RIM.y, 6);
  });

  it('macht aus einem flachen Wurf zum Ziel einen Bogen', () => {
    const hit = helped(thrown(500, 0), { x: 260, y: 90 }, REACH);
    expect(hit).not.toBeNull();
    expect(fly(hit!.flight, hit!.seconds).x).toBeCloseTo(260, 6);
  });

  it('lässt weit danebengehende und losgelassene Waren fallen', () => {
    expect(helped(thrown(-600, -300), RIM, REACH)).toBeNull();
    expect(helped(thrown(2400, -700), RIM, REACH)).toBeNull();
    expect(helped(thrown(20, -30), RIM, REACH)).toBeNull();
  });
});

describe('tumble', () => {
  const room: Room = { left: 20, right: 300, top: 10, bottom: 280 };

  it('bleibt immer im Schaufenster und liegt bald still', () => {
    for (const [vx, vy] of [
      [2600, -1800],
      [-3000, 200],
      [0, 0],
    ] as const) {
      let state = { flight: { x: 150, y: 120, vx, vy } as Flight, resting: false };
      let frames = 0;
      while (!state.resting && frames < 600) {
        state = tumble(state.flight, 1 / 60, room);
        frames += 1;
        expect(state.flight.x).toBeGreaterThanOrEqual(room.left);
        expect(state.flight.x).toBeLessThanOrEqual(room.right);
        expect(state.flight.y).toBeGreaterThanOrEqual(room.top);
        expect(state.flight.y).toBeLessThanOrEqual(room.bottom);
      }
      expect(state.resting).toBe(true);
      expect(frames).toBeLessThan(180);
    }
  });
});
