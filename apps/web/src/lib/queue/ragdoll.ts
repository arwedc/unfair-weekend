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
/** Vom Kragen bis zum Schwerpunkt. */
const LENGTH = 90;
/** Wie straff der Kragen der Hand folgt. */
const GRIP = 900;
/** Luftwiderstand, damit das Schwingen ausläuft. */
const DRAG = 3.4;
const MAX_ANGLE = 1.2;
/** So schnell darf sie höchstens fliegen, sonst ist sie weg. */
const MAX_THROW = 1100;
const STEP = 1 / 120;

export const resting = ({ x, y }: Point): Body => ({ x, y, vx: 0, vy: 0, angle: 0, spin: 0 });

const clamp = (value: number, limit: number) => Math.min(limit, Math.max(-limit, value));

/** Rechnet in kleinen, gleichen Schritten, damit es auf jedem Bildschirm gleich aussieht. */
function advance(body: Body, seconds: number, step: (body: Body) => Body): Body {
  let next = body;
  for (let rest = Math.min(seconds, 0.1); rest > 0; rest -= STEP) next = step(next);
  return next;
}

/** In der Hand: Sie hängt am Kragen und schwingt bei jeder Bewegung nach. */
export function dangle(body: Body, hand: Point, seconds: number): Body {
  return advance(body, seconds, ({ x, y, vx, vy, angle, spin }) => {
    const ax = GRIP * (hand.x - x) - 2 * Math.sqrt(GRIP) * vx;
    const ay = GRIP * (hand.y - y) - 2 * Math.sqrt(GRIP) * vy;
    // Wer ruckartig nach unten zieht, soll sie nicht auf den Kopf stellen.
    const weight = Math.max(GRAVITY * 0.2, GRAVITY - ay);
    const pull = (ax * Math.cos(angle) - weight * Math.sin(angle)) / LENGTH;
    const turning = spin + (pull - DRAG * spin) * STEP;
    const turned = angle + turning * STEP;
    return {
      x: x + (vx + ax * STEP) * STEP,
      y: y + (vy + ay * STEP) * STEP,
      vx: vx + ax * STEP,
      vy: vy + ay * STEP,
      angle: clamp(turned, MAX_ANGLE),
      // Am Anschlag prallt sie leicht zurück.
      spin: Math.abs(turned) > MAX_ANGLE ? -0.2 * turning : turning,
    };
  });
}

/** Losgelassen: Sie fliegt noch ein Stück, fällt und dreht sich dabei auf die Füße. */
export function fall(body: Body, seconds: number): Body {
  const thrown = { ...body, vx: clamp(body.vx, MAX_THROW), vy: clamp(body.vy, MAX_THROW * 1.4) };
  return advance(thrown, seconds, ({ x, y, vx, vy, angle, spin }) => {
    const turning = spin + (-160 * angle - 20 * spin) * STEP;
    return {
      x: x + vx * STEP,
      y: y + vy * STEP,
      vx: vx * (1 - 1.5 * STEP),
      vy: vy + GRAVITY * STEP,
      angle: angle + turning * STEP,
      spin: turning,
    };
  });
}
