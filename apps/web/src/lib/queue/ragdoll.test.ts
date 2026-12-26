import { describe, expect, it } from 'vitest';
import { dangle, fall, resting, type Body } from './ragdoll';

const FRAME = 1 / 60;

/** Lässt `count` Bilder ablaufen und merkt sich alle. */
function play(body: Body, count: number, step: (body: Body, frame: number) => Body): Body[] {
  const frames = [body];
  for (let frame = 0; frame < count; frame++) frames.push(step(frames.at(-1) as Body, frame));
  return frames;
}

describe('Figur in der Hand', () => {
  it('hängt still, solange sich die Hand nicht bewegt', () => {
    const [last] = play(resting({ x: 50, y: 80 }), 30, (body) =>
      dangle(body, { x: 50, y: 80 }, FRAME),
    ).slice(-1);
    expect(last).toMatchObject({ x: 50, y: 80, angle: 0, spin: 0 });
  });

  it('folgt der Hand, bleibt unten zurück und pendelt aus', () => {
    // Nach rechts gezogen schwingt der Körper nach links, das ist im Uhrzeigersinn.
    const frames = play(resting({ x: 0, y: 0 }), 300, (body, frame) =>
      dangle(body, { x: Math.min(300, frame * 20), y: 0 }, FRAME),
    );
    const angles = frames.map(({ angle }) => angle);
    expect(Math.max(...angles.slice(0, 15))).toBeGreaterThan(0.3);
    expect(Math.min(...angles)).toBeLessThan(-0.1);
    expect(Math.max(...angles.map(Math.abs))).toBeLessThanOrEqual(1.2);
    expect(frames.at(-1)?.x).toBeCloseTo(300, 0);
    expect(Math.abs(angles.at(-1) as number)).toBeLessThan(0.05);
  });

  it('bleibt auch bei wildem Schütteln im Rahmen', () => {
    const frames = play(resting({ x: 0, y: 0 }), 240, (body, frame) =>
      dangle(body, { x: frame % 4 < 2 ? 400 : -400, y: frame % 6 < 3 ? 300 : -300 }, FRAME),
    );
    for (const body of frames) {
      expect(Object.values(body).every(Number.isFinite)).toBe(true);
      expect(Math.abs(body.angle)).toBeLessThanOrEqual(1.2);
    }
  });
});

describe('losgelassene Figur', () => {
  it('fällt, fliegt in Wurfrichtung und landet auf den Füßen', () => {
    const start = { ...resting({ x: 0, y: 0 }), vx: -600, angle: 1 };
    const last = play(start, 40, (body) => fall(body, FRAME)).at(-1) as Body;
    expect(last.y).toBeGreaterThan(300);
    expect(last.x).toBeLessThan(-150);
    expect(Math.abs(last.angle)).toBeLessThan(0.05);
  });

  it('lässt sich nicht aus dem Bild schleudern', () => {
    const start = { ...resting({ x: 0, y: 0 }), vx: -9000, vy: -9000 };
    const last = play(start, 60, (body) => fall(body, FRAME)).at(-1) as Body;
    expect(last.x).toBeGreaterThan(-1100);
  });
});
