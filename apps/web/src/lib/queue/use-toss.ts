'use client';

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  type MouseEvent,
  type PointerEvent,
  type RefObject,
} from 'react';
import { prefersReducedMotion } from './moves';
import { GOOD_BOX } from './basket';
import type { Point } from './stamp';
import { arc, fly, helped, tumble, type Flight, type Room } from './toss';

/** So viele Pixel darf ein Tippen verrutschen, ohne als Ziehen zu gelten. */
const TAP_TOLERANCE = 6;
/** Aus so vielen Millisekunden vor dem Loslassen kommt der Schwung. */
const SWING_MS = 90;
/** So lange liegt eine Ware nach einem Fehlwurf am Boden, bevor sie zurück ins Regal hüpft. */
const LYING_SECONDS = 0.35;

/** Lage einer Ware: Drehung in Grad, Größe gegenüber dem Regal. */
interface Pose extends Point {
  angle: number;
  scale: number;
}

interface Trip {
  phase: 'held' | 'flying' | 'tumbling' | 'lying';
  flight: Flight;
  /** Sekunden bis zum Ziel oder bis zum Aufstehen. */
  left: number;
  angle: number;
  /** Grad je Sekunde. */
  spin: number;
  scale: number;
  /** Wohin Drehung und Größe bis zum Ziel wollen. */
  goal: { angle: number; scale: number; done: () => void } | null;
  hand: Point | null;
  last: number;
  frame: number;
}

/**
 * An diesem Punkt misst und dreht man eine Ware, als Anteil von Breite und Höhe. In der Zeichnung
 * ist das (36, 96), daran hängt sie auch in der Kiepe.
 */
const GRIP = { x: (36 - GOOD_BOX.x) / GOOD_BOX.width, y: (96 - GOOD_BOX.y) / GOOD_BOX.height };
export const GRIP_ORIGIN = `${GRIP.x * 100}% ${GRIP.y * 100}%`;

const shelfOf = (button: Element) => button.querySelector<HTMLElement>('[data-shelf]');
const goodOf = (button: Element) => button.querySelector<HTMLElement>('[data-good]');

/**
 * Waren aus dem Regal in die Kiepe werfen. Antippen genügt immer, dann fliegt die Ware im Bogen von
 * allein. Man kann sie auch nehmen, ziehen und werfen, dabei hilft das Ziel großzügig mit. Daneben
 * heißt: Sie fällt, springt und hüpft zurück ins Regal, nichts geht verloren.
 *
 * Jeder Knopf (`handle`) enthält den festen Platz (`data-shelf`) und darin die bewegliche Ware
 * (`data-good`). React zeichnet beim Fliegen nichts neu.
 */
export function useToss<Key extends string>({
  pane,
  landing,
  reach,
  onCatch,
  onMiss,
  onBack,
}: {
  /** Schaufenster. Nichts fliegt darüber hinaus. */
  pane: RefObject<HTMLElement | null>;
  /** Wo die Ware in der Kiepe landet, gemessen im Fenster des Browsers. */
  landing: (key: Key) => Pose | null;
  /** So viele Pixel daneben gilt ein Wurf noch als Treffer. */
  reach: () => number;
  onCatch: (key: Key) => void;
  onMiss: () => void;
  /** Wieder aus der Kiepe genommen. */
  onBack: (key: Key) => void;
}) {
  const trips = useRef(new Map<HTMLElement, Trip>());
  const events = useRef({ landing, reach, onCatch, onMiss, onBack });
  useEffect(() => {
    events.current = { landing, reach, onCatch, onMiss, onBack };
  });

  useEffect(() => {
    const all = trips.current;
    return () => all.forEach(({ frame }) => cancelAnimationFrame(frame));
  }, []);

  /** Platz im Regal, gemessen im Fenster des Browsers. */
  const home = useCallback((button: Element): Point & { height: number } => {
    const { left, top, width, height } = (shelfOf(button) ?? button).getBoundingClientRect();
    return { x: left + GRIP.x * width, y: top + GRIP.y * height, height };
  }, []);

  /** Innenraum für die Mitte der Ware, damit am Glas nichts abgeschnitten ist. */
  const room = useCallback(
    (height: number): Room => {
      const glass = pane.current?.getBoundingClientRect();
      const side = height * 0.3;
      return {
        left: (glass?.left ?? 0) + side,
        right: (glass?.right ?? 0) - side,
        top: (glass?.top ?? 0) + height * 0.76,
        bottom: (glass?.bottom ?? 0) - height * 0.34,
      };
    },
    [pane],
  );

  /** Stellt die Ware zurück an ihren Platz, sichtbar oder unsichtbar in der Kiepe. */
  const settle = useCallback((button: HTMLElement, packed: boolean) => {
    const trip = trips.current.get(button);
    if (trip) cancelAnimationFrame(trip.frame);
    trips.current.delete(button);
    button.style.zIndex = '';
    delete button.dataset.moving;
    const good = goodOf(button);
    if (!good) return;
    good.style.transform = '';
    good.style.visibility = packed ? 'hidden' : '';
  }, []);

  const start = useCallback(
    (button: HTMLElement, trip: Omit<Trip, 'last' | 'frame'>) => {
      const running = trips.current.get(button);
      if (running) cancelAnimationFrame(running.frame);
      const state: Trip = { ...trip, last: performance.now(), frame: 0 };
      trips.current.set(button, state);
      button.style.zIndex = '20';
      button.dataset.moving = '';
      const step = (now: number) => {
        const good = goodOf(button);
        const place = home(button);
        if (!good) return;
        const seconds = Math.min(0.05, Math.max(0, now - state.last) / 1000);
        state.last = now;
        const space = room(place.height);

        if (state.phase === 'held' && state.hand) {
          const follow = 1 - Math.exp(-seconds * 32);
          const x = Math.min(space.right, Math.max(space.left, state.hand.x));
          const y = Math.min(space.bottom, Math.max(space.top, state.hand.y));
          const dx = (x - state.flight.x) * follow;
          state.flight.x += dx;
          state.flight.y += (y - state.flight.y) * follow;
          state.angle += (Math.min(24, Math.max(-24, dx * 3)) - state.angle) * follow * 0.5;
          state.scale += (1.1 - state.scale) * follow * 0.5;
        } else if (state.phase === 'flying' && state.goal) {
          const now = Math.min(seconds, state.left);
          const part = state.left > 0 ? now / state.left : 1;
          state.flight = fly(state.flight, now);
          state.angle += (state.goal.angle - state.angle) * part;
          state.scale += (state.goal.scale - state.scale) * part;
          state.left -= now;
          if (state.left <= 0.001) {
            state.goal.done();
            return;
          }
        } else if (state.phase === 'tumbling') {
          const { flight, resting } = tumble(state.flight, seconds, space);
          state.flight = flight;
          state.angle += state.spin * seconds;
          state.scale += (1 - state.scale) * Math.min(1, seconds * 10);
          if (resting) {
            state.phase = 'lying';
            state.left = LYING_SECONDS;
          }
        } else if (state.phase === 'lying') {
          // Legt sich auf die kürzere Seite und wartet kurz.
          const rest = Math.round(state.angle / 90) * 90;
          state.angle += (rest - state.angle) * Math.min(1, seconds * 16);
          state.left -= seconds;
          if (state.left <= 0) {
            const { flight, seconds: way } = arc(state.flight, place, place.y - 26);
            state.phase = 'flying';
            state.flight = flight;
            state.left = way;
            state.goal = { angle: 0, scale: 1, done: () => settle(button, false) };
            // Auf dem kürzesten Weg wieder aufrecht.
            state.angle -= Math.round(state.angle / 360) * 360;
          }
        }

        const { x, y } = state.flight;
        good.style.transform = `translate(${x - place.x}px, ${y - place.y}px) rotate(${state.angle}deg) scale(${state.scale})`;
        state.frame = requestAnimationFrame(step);
      };
      step(state.last);
    },
    [home, room, settle],
  );

  /** Fliegt im Bogen in die Kiepe. */
  const send = useCallback(
    (button: HTMLElement, key: Key, from: Pose, ready?: { flight: Flight; seconds: number }) => {
      const goal = events.current.landing(key);
      const done = () => {
        settle(button, true);
        events.current.onCatch(key);
      };
      if (!goal || prefersReducedMotion()) {
        done();
        return;
      }
      const { height } = home(button);
      const top = Math.max(room(height).top, Math.min(from.y, goal.y) - height * 0.45);
      const { flight, seconds } = ready ?? arc(from, goal, top);
      start(button, {
        phase: 'flying',
        flight,
        left: seconds,
        angle: from.angle,
        spin: 0,
        scale: from.scale,
        // Dreht sich unterwegs einmal um sich selbst.
        goal: { angle: goal.angle + 360, scale: goal.scale, done },
        hand: null,
      });
    },
    [home, room, settle, start],
  );

  /** Hüpft an ihren Platz im Regal. */
  const goHome = useCallback(
    (button: HTMLElement, from: Pose, turns = 0) => {
      const place = home(button);
      const top = Math.max(room(place.height).top, Math.min(from.y, place.y) - place.height * 0.4);
      const { flight, seconds } = arc(from, place, top);
      start(button, {
        phase: 'flying',
        flight,
        left: seconds,
        angle: from.angle,
        spin: 0,
        scale: from.scale,
        goal: { angle: turns * 360, scale: 1, done: () => settle(button, false) },
        hand: null,
      });
    },
    [home, room, settle, start],
  );

  /** Hüpft aus der Kiepe zurück ins Regal. */
  const putBack = useCallback(
    (button: HTMLElement, key: Key) => {
      const from = events.current.landing(key);
      events.current.onBack(key);
      const good = goodOf(button);
      if (good) good.style.visibility = '';
      if (from && !prefersReducedMotion()) goHome(button, from, -1);
      else settle(button, false);
    },
    [goHome, settle],
  );

  // --- Mit Maus oder Finger ------------------------------------------------
  const press = useRef<{
    button: HTMLElement;
    pointer: number;
    from: Point;
    /** Von der Hand zum Schwerpunkt der Ware. */
    offset: Point;
    moved: boolean;
    trail: { x: number; y: number; at: number }[];
  } | null>(null);
  const dragged = useRef(false);

  const letGo = useCallback(
    (key: Key, thrown: boolean) => {
      const hold = press.current;
      press.current = null;
      if (!hold?.moved) return;
      const trip = trips.current.get(hold.button);
      if (!trip) return;
      const { x, y } = trip.flight;
      const recent = hold.trail.filter(({ at }) => at >= (hold.trail.at(-1)?.at ?? 0) - SWING_MS);
      const [first, last] = [recent[0], recent.at(-1)];
      const span = first && last ? Math.max(8, last.at - first.at) / 1000 : 1;
      const flight: Flight = {
        x,
        y,
        vx: thrown && first && last ? (last.x - first.x) / span : 0,
        vy: thrown && first && last ? (last.y - first.y) / span : 0,
      };
      const goal = events.current.landing(key);
      const wide = events.current.reach();
      const from = { x, y, angle: trip.angle, scale: trip.scale };
      if (goal && thrown && Math.hypot(goal.x - x, goal.y - y) < wide * 1.2) {
        send(hold.button, key, from);
        return;
      }
      const hit = goal && thrown ? helped(flight, goal, wide) : null;
      if (hit) {
        send(hold.button, key, from, hit);
        return;
      }
      if (prefersReducedMotion()) {
        settle(hold.button, false);
        return;
      }
      // Nur losgelassen, nicht geworfen: Sie hüpft gleich zurück.
      if (Math.hypot(flight.vx, flight.vy) < 220) {
        goHome(hold.button, from);
        return;
      }
      events.current.onMiss();
      start(hold.button, {
        ...trip,
        phase: 'tumbling',
        flight,
        spin: Math.min(540, Math.max(-540, flight.vx * 0.7)),
        goal: null,
        hand: null,
      });
    },
    [goHome, send, settle, start],
  );

  /** Für den Knopf einer Ware. `packed`: Sie liegt schon in der Kiepe. */
  const handle = useMemo(
    () => (key: Key, packed: boolean) => ({
      onPointerDown(event: PointerEvent<HTMLElement>) {
        dragged.current = false;
        const button = event.currentTarget;
        if (packed || event.button !== 0 || 'moving' in button.dataset) return;
        const place = home(button);
        press.current = {
          button,
          pointer: event.pointerId,
          from: { x: event.clientX, y: event.clientY },
          offset: { x: place.x - event.clientX, y: place.y - event.clientY },
          moved: false,
          trail: [],
        };
        button.setPointerCapture(event.pointerId);
      },
      onPointerMove(event: PointerEvent<HTMLElement>) {
        const hold = press.current;
        if (hold?.pointer !== event.pointerId) return;
        const { clientX: x, clientY: y } = event;
        hold.trail.push({ x, y, at: event.timeStamp });
        const hand = { x: x + hold.offset.x, y: y + hold.offset.y };
        const trip = trips.current.get(hold.button);
        if (hold.moved) {
          if (trip) trip.hand = hand;
          return;
        }
        if (Math.hypot(x - hold.from.x, y - hold.from.y) <= TAP_TOLERANCE) return;
        hold.moved = true;
        const place = home(hold.button);
        start(hold.button, {
          phase: 'held',
          flight: { x: place.x, y: place.y, vx: 0, vy: 0 },
          left: 0,
          angle: 0,
          spin: 0,
          scale: 1,
          goal: null,
          hand,
        });
      },
      onPointerUp(event: PointerEvent<HTMLElement>) {
        if (press.current?.pointer !== event.pointerId) return;
        dragged.current = press.current.moved;
        letGo(key, true);
      },
      // Der Finger scrollt doch die Seite: Die Ware fällt und hüpft zurück.
      onPointerCancel(event: PointerEvent<HTMLElement>) {
        if (press.current?.pointer === event.pointerId) letGo(key, false);
      },
      onClick(event: MouseEvent<HTMLElement>) {
        // Nach dem Ziehen kommt noch ein Klick, mit der Tastatur nie (`detail` ist dann 0).
        if (event.detail !== 0 && dragged.current) return;
        const button = event.currentTarget;
        if (packed) putBack(button, key);
        else if (!('moving' in button.dataset)) {
          send(button, key, { ...home(button), angle: 0, scale: 1 });
        }
      },
    }),
    [home, letGo, putBack, send, start],
  );

  return { handle, putBack };
}
