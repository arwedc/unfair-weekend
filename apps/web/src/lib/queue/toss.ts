import type { Point } from './stamp';

/** Eine Ware in der Luft: wo sie ist und wie schnell sie fliegt. */
export interface Flight extends Point {
  vx: number;
  vy: number;
}

/** Alles in Pixeln und Sekunden, etwas langsamer als in echt, damit man zuschauen kann. */
const GRAVITY = 1150;
/** So viel Schwung bleibt nach dem Aufprall. */
const REBOUND = 0.4;
/** Darunter ist ein Wurf kein Wurf, sondern losgelassen. */
const THROW_SPEED = 140;

const fallTime = (height: number) => Math.sqrt((2 * Math.max(0, height)) / GRAVITY);

/** Eine Zeitspanne weiter auf derselben Flugbahn. */
export function fly({ x, y, vx, vy }: Flight, seconds: number): Flight {
  return {
    x: x + vx * seconds,
    y: y + vy * seconds + (GRAVITY / 2) * seconds ** 2,
    vx,
    vy: vy + GRAVITY * seconds,
  };
}

/** Bogen von `from` nach `to`, der höchste Punkt liegt bei `top`. Dazu die Dauer in Sekunden. */
export function arc(from: Point, to: Point, top: number): { flight: Flight; seconds: number } {
  const peak = Math.min(top, from.y, to.y);
  const up = fallTime(from.y - peak);
  const seconds = Math.max(0.2, up + fallTime(to.y - peak));
  return {
    flight: {
      ...from,
      vx: (to.x - from.x) / seconds,
      vy: (to.y - from.y) / seconds - (GRAVITY / 2) * seconds,
    },
    seconds,
  };
}

/** Zeit, bis die Ware von oben auf der Höhe `y` ankommt. `null`, wenn sie so hoch nicht kommt. */
function timeTo(y: number, flight: Flight): number | null {
  const peak = flight.y - (flight.vy < 0 ? flight.vy ** 2 / (2 * GRAVITY) : 0);
  if (peak > y) return null;
  return Math.max(0, flight.vy < 0 ? -flight.vy / GRAVITY : 0) + fallTime(y - peak);
}

/**
 * Zielhilfe für einen Wurf von Hand. Geht er ungefähr auf `target`, trifft er: Dann kommt die
 * Flugbahn zurück, die genau dort endet. `null` heißt daneben.
 */
export function helped(
  flight: Flight,
  target: Point,
  reach: number,
): { flight: Flight; seconds: number } | null {
  if (Math.hypot(flight.vx, flight.vy) < THROW_SPEED) return null;
  // Zu flach geworfen: Wer in die richtige Richtung zielt, bekommt den Bogen dazu.
  const towards = Math.sign(target.x - flight.x) === Math.sign(flight.vx);
  const lofted = timeTo(target.y, flight) === null && towards;
  if (lofted) {
    const direct = arc(flight, target, Math.min(flight.y, target.y) - reach * 0.5);
    return Math.abs(flight.vx) > THROW_SPEED ? direct : null;
  }
  const seconds = timeTo(target.y, flight);
  if (seconds === null || seconds < 0.08) return null;
  const lands = flight.x + flight.vx * seconds;
  if (Math.abs(lands - target.x) > reach) return null;
  return { flight: { ...flight, vx: (target.x - flight.x) / seconds }, seconds };
}

/** Wände und Boden, zwischen denen eine Ware herumspringt. */
export interface Room {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

/** Eine Zeitspanne weiter, mit Abprallen. `resting`, sobald sie am Boden nicht mehr springt. */
export function tumble(
  flight: Flight,
  seconds: number,
  room: Room,
): { flight: Flight; resting: boolean } {
  const next = fly(flight, seconds);
  if (next.x < room.left || next.x > room.right) {
    next.x = Math.min(room.right, Math.max(room.left, next.x));
    next.vx *= -REBOUND;
  }
  if (next.y < room.top) {
    next.y = room.top;
    next.vy = Math.abs(next.vy) * REBOUND;
  }
  if (next.y < room.bottom) return { flight: next, resting: false };
  next.y = room.bottom;
  next.vy = -Math.abs(next.vy) * REBOUND;
  next.vx *= 0.7;
  const resting = Math.abs(next.vy) < 100;
  return { flight: resting ? { ...next, vx: 0, vy: 0 } : next, resting };
}
