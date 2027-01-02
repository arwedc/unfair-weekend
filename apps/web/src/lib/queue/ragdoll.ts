import type { Point } from './stamp';

/** Die eigene Figur in der Luft: wo ihr Kragen ist, wie schnell er sich bewegt, wie schräg sie hängt. */
export interface Body extends Point {
  vx: number;
  vy: number;
  /** Drehung um den Kragen im Uhrzeigersinn, in Radiant. */
  angle: number;
  spin: number;
}

/** Alles in Pixeln und Sekunden, abgestimmt nach Augenmaß auf eine Figur von etwa 160 Pixeln. */
const GRAVITY = 3200;
const STEP = 1 / 120;

export const resting = ({ x, y }: Point): Body => ({ x, y, vx: 0, vy: 0, angle: 0, spin: 0 });

/**
 * In der Luft: Sie fliegt noch ein Stück, fällt und dreht sich dabei auf die Füße. Gerechnet wird in
 * kleinen, gleichen Schritten, damit es auf jedem Bildschirm gleich aussieht.
 */
export function fall(body: Body, seconds: number): Body {
  let next = body;
  for (let rest = Math.min(seconds, 0.1); rest > 0; rest -= STEP) {
    const { x, y, vx, vy, angle, spin } = next;
    const turning = spin + (-160 * angle - 20 * spin) * STEP;
    next = {
      x: x + vx * STEP,
      y: y + vy * STEP,
      vx: vx * (1 - 1.5 * STEP),
      vy: vy + GRAVITY * STEP,
      angle: angle + turning * STEP,
      spin: turning,
    };
  }
  return next;
}
