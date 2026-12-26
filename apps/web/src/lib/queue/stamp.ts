import { steadyRandom } from './random';

/** Punkt oder Abstand in Pixeln. */
export interface Point {
  x: number;
  y: number;
}

/** Abdruck auf dem Zettel: Mitte in Prozent seiner Breite und Höhe, Drehung in Grad. */
export interface Mark extends Point {
  turn: number;
}

/** Ein Zettel, der schief auf dem Tisch liegt. */
export interface Paper {
  center: Point;
  width: number;
  height: number;
  /** Drehung in Grad, im Uhrzeigersinn. */
  tilt: number;
}

export const add = (a: Point, b: Point): Point => ({ x: a.x + b.x, y: a.y + b.y });
export const subtract = (a: Point, b: Point): Point => ({ x: a.x - b.x, y: a.y - b.y });

function rotate({ x, y }: Point, degrees: number): Point {
  const angle = (degrees * Math.PI) / 180;
  const [sin, cos] = [Math.sin(angle), Math.cos(angle)];
  return { x: x * cos - y * sin, y: x * sin + y * cos };
}

/** Welche Stelle des Zettels liegt unter diesem Punkt auf dem Tisch? `null`, wenn er daneben liegt. */
export function paperSpot(point: Point, paper: Paper): Point | null {
  const { x, y } = rotate(subtract(point, paper.center), -paper.tilt);
  const spot = { x: 50 + (x / paper.width) * 100, y: 50 + (y / paper.height) * 100 };
  return spot.x >= 0 && spot.x <= 100 && spot.y >= 0 && spot.y <= 100 ? spot : null;
}

/** Umgekehrt: der Punkt auf dem Tisch zu einer Stelle des Zettels. */
export function tablePoint(spot: Point, paper: Paper): Point {
  const fromCenter = {
    x: ((spot.x - 50) / 100) * paper.width,
    y: ((spot.y - 50) / 100) * paper.height,
  };
  return add(paper.center, rotate(fromCenter, paper.tilt));
}

/** Drehung des Abdrucks: von Hand gestempelt sitzt nie einer gerade. */
export const randomTurn = (random: () => number = Math.random) => Math.round(random() * 34 - 22);

/** Abdruck auf einem Zettel, der schon länger gestempelt ist: bei jeder Nummer etwas anders. */
export function steadyMark(number: number): Mark {
  const random = steadyRandom(number * 6151);
  return { x: 62 + random() * 12, y: 62 + random() * 10, turn: randomTurn(random) };
}
