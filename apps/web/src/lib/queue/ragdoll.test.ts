import { describe, expect, it } from 'vitest';
import { fall, resting, type Body } from './ragdoll';

describe('Figur in der Luft', () => {
  it('steigt erst, fliegt in Sprungrichtung und landet auf den Füßen', () => {
    const frames: Body[] = [{ ...resting({ x: 0, y: 0 }), vx: -600, vy: -800, angle: 1 }];
    for (let frame = 0; frame < 60; frame++) frames.push(fall(frames.at(-1) as Body, 1 / 60));
    const last = frames.at(-1) as Body;
    expect(Math.min(...frames.map(({ y }) => y))).toBeLessThan(-80);
    expect(last.y).toBeGreaterThan(300);
    expect(last.x).toBeLessThan(-150);
    expect(Math.abs(last.angle)).toBeLessThan(0.05);
  });
});
