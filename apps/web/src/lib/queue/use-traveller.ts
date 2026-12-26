'use client';

import { useCallback, useEffect, useMemo, useRef, type PointerEvent, type RefObject } from 'react';
import { bounce, pose, prefersReducedMotion, sprint } from './moves';
import { dangle, fall, resting, type Body } from './ragdoll';
import type { Point } from './stamp';

/** Hier hält man die Figur: am Kragen, als Anteil ihrer Breite und Höhe. */
export const COLLAR = { x: 0.5, y: 0.27 };
/** So viele Pixel darf ein Tippen verrutschen, ohne als Ziehen zu gelten. */
const TAP_TOLERANCE = 7;
/** Pixel in der Sekunde. */
const RUN_SPEED = 560;

/** So viel größer ist sie beim Rennen, denn sie läuft vor den anderen vorbei. */
const CLOSER = 0.14;

/** Schaufenster, trägt `data-cabin`. */
const cabinOf = (element: Element) => element.closest('[data-cabin]')?.getBoundingClientRect();

const toDegrees = (radians: number) => (radians * 180) / Math.PI;

interface Journey {
  phase: 'held' | 'back' | 'falling' | 'landed' | 'running';
  body: Body;
  hand: Point;
  /** Ihr Platz im Schaufenster, dort ist sie größer als auf der Straße. */
  home: Point & { scale: number };
  scale: number;
  width: number;
  height: number;
  /** Wie weit sie vor den anderen läuft, 0 bis 1. */
  front: number;
  /** Uhrzeit beim Greifen und beim letzten Bild. */
  since: number;
  last: number;
  stopRunning?: () => void;
}

/**
 * Die eigene Figur auf dem Weg vom Schaufenster in die Schlange. Man nimmt sie in die Hand, sie
 * zappelt am Kragen. Losgelassen fällt sie auf die Straße, und von dort rennt sie zum freien Platz.
 * Dicht an ihrem alten Platz losgelassen stellt sie sich wieder ins Schaufenster.
 *
 * `layer` ist eine feste Ebene über der Seite mit einer `Person` darin. React zeichnet dabei nichts
 * neu, die Lage kommt mit jedem Bild direkt an das Element.
 */
export function useTraveller({
  layer,
  spot,
  movable,
  cameraLeft,
  onLeave,
  onBack,
  onLanded,
  onArrived,
  onTap,
}: {
  layer: RefObject<HTMLElement | null>;
  /** Der freie Platz. Seine Unterkante ist der Boden, seine Höhe die Größe der Leute. */
  spot: RefObject<HTMLElement | null>;
  /** Lässt sie sich gerade mitnehmen? Sonst kann man sie nur antippen. */
  movable: boolean;
  /** So viele Pixel fährt die Kamera noch, bis der freie Platz an seiner Stelle ist. */
  cameraLeft: () => number;
  /** Hängt in der Hand. */
  onLeave: () => void;
  /** Steht wieder im Schaufenster. */
  onBack: () => void;
  /** Auf der Straße gelandet, `x` ist die Stelle im Fenster des Browsers. */
  onLanded: (x: number) => void;
  onArrived: () => void;
  /** Nur angetippt, `height` ist die Stelle von oben (0) bis unten (1). */
  onTap: (height: number) => void;
}) {
  const journey = useRef<Journey | null>(null);
  const frame = useRef(0);
  const press = useRef<Point | null>(null);
  const events = useRef({ movable, cameraLeft, onLeave, onBack, onLanded, onArrived, onTap });
  useEffect(() => {
    events.current = { movable, cameraLeft, onLeave, onBack, onLanded, onArrived, onTap };
  });

  /** Räumt die Ebene auf. Danach steht die Figur wieder da, wo React sie zeichnet. */
  const stop = useCallback(() => {
    cancelAnimationFrame(frame.current);
    journey.current?.stopRunning?.();
    journey.current = null;
    if (!layer.current) return;
    layer.current.style.visibility = 'hidden';
    pose(layer.current);
  }, [layer]);
  useEffect(() => stop, [stop]);

  const tick = useCallback(
    function next(now: number) {
      const trip = journey.current;
      const element = layer.current;
      const goal = spot.current?.getBoundingClientRect();
      if (!trip || !element || !goal) return;
      const seconds = (now - trip.last) / 1000;
      const age = (now - trip.since) / 1000;
      trip.last = now;
      const standing = goal.bottom - (1 - COLLAR.y) * trip.height;
      const turned = toDegrees(trip.body.angle);

      if (trip.phase === 'held' || trip.phase === 'back') {
        const target = trip.phase === 'held' ? trip.hand : trip.home;
        const scale = trip.phase === 'held' ? 1 : trip.home.scale;
        trip.body = dangle(trip.body, target, seconds);
        trip.scale += (scale - trip.scale) * Math.min(1, seconds * 14);
        // Zappelt erst heftig und gibt dann langsam auf.
        const kick = 26 * Math.exp(-age / 2.2) + 6;
        pose(element, {
          head: -turned * 0.35 + 4 * Math.sin(age * 5),
          arm: -turned * 0.7 - 28 + kick * Math.sin(age * 9),
          armBack: -turned * 0.7 + 24 - kick * Math.sin(age * 10),
          leg: -turned * 0.5 + kick * Math.sin(age * 11),
          legBack: -turned * 0.5 - kick * Math.sin(age * 11.6),
        });
        const { x, y, vx, vy } = trip.body;
        if (
          trip.phase === 'back' &&
          Math.hypot(x - target.x, y - target.y) < 2 &&
          Math.hypot(vx, vy) < 60
        ) {
          stop();
          events.current.onBack();
          return;
        }
      } else if (trip.phase === 'falling') {
        trip.body = fall(trip.body, seconds);
        trip.scale += (1 - trip.scale) * Math.min(1, seconds * 14);
        const edge = trip.width;
        trip.body.x = Math.min(window.innerWidth - edge, Math.max(edge, trip.body.x));
        const wave = 22 * Math.sin(age * 24);
        pose(element, { arm: -120 + wave, armBack: -140 - wave, leg: -16, legBack: 18 });
        if (trip.body.y >= standing) {
          trip.phase = 'landed';
          trip.body = resting({ x: trip.body.x, y: standing });
          trip.scale = 1;
          pose(element);
          bounce(element, 1);
          events.current.onLanded(trip.body.x);
        }
      } else {
        // Steht oder rennt auf dem Boden, auch wenn die Seite dabei scrollt.
        if (trip.phase === 'running') {
          const riding = Math.abs(events.current.cameraLeft());
          const rest = goal.left + goal.width / 2 + events.current.cameraLeft() - trip.body.x;
          const step = Math.min(Math.abs(rest), RUN_SPEED * seconds);
          trip.body.x += Math.sign(rest) * step;
          // Solange die Kamera fährt, läuft sie nach links an allen vorbei.
          element.dataset.facing = rest < -1 || riding > 1 ? 'left' : 'right';
          const lane = riding > 1 || Math.abs(rest) > trip.width * 1.5 ? 1 : 0;
          trip.front += (lane - trip.front) * Math.min(1, seconds * 9);
          // Hat jemand die Straße weggezogen, muss niemand warten, bis sie außerhalb ankommt.
          const gone = trip.body.x < -trip.width || trip.body.x > window.innerWidth + trip.width;
          if (gone || (riding < 1 && Math.abs(rest) < 1 && trip.front < 0.08)) {
            element.dataset.facing = 'right';
            stop();
            events.current.onArrived();
            return;
          }
        }
        trip.scale = 1 + CLOSER * trip.front;
        trip.body.y = standing + (0.1 - CLOSER * (1 - COLLAR.y)) * trip.height * trip.front;
      }

      const { x, y, angle } = trip.body;
      element.style.transform = `translate(${x - COLLAR.x * trip.width}px, ${
        y - COLLAR.y * trip.height
      }px) rotate(${angle}rad) scale(${trip.scale})`;
      frame.current = requestAnimationFrame(next);
    },
    [layer, spot, stop],
  );

  const grab = useCallback(
    (from: DOMRect, hand: Point) => {
      const element = layer.current;
      const height = spot.current?.getBoundingClientRect().height;
      if (!element || !height) return;
      stop();
      const home = {
        x: from.left + COLLAR.x * from.width,
        y: from.top + COLLAR.y * from.height,
        scale: from.height / height,
      };
      const now = performance.now();
      journey.current = {
        phase: 'held',
        body: resting(home),
        hand,
        home,
        scale: home.scale,
        height,
        width: (from.width / from.height) * height,
        front: 0,
        since: now,
        last: now,
      };
      element.style.height = `${height}px`;
      element.dataset.facing = 'right';
      tick(now);
      element.style.visibility = 'visible';
      events.current.onLeave();
    },
    [layer, spot, stop, tick],
  );

  const letGo = useCallback((cabin: DOMRect | undefined) => {
    const trip = journey.current;
    if (trip?.phase !== 'held') return;
    const { x, y } = trip.hand;
    // Am Handy steht die Schlange vor dem Schaufenster, deshalb zählt nur die Stelle, wo sie stand.
    const inside =
      cabin &&
      x > trip.home.x - trip.width * 0.6 &&
      x < cabin.right &&
      y > cabin.top &&
      y < cabin.bottom + 24;
    trip.phase = inside ? 'back' : 'falling';
    if (!inside && prefersReducedMotion()) trip.body.y = window.innerHeight;
  }, []);

  /** Bricht ab, falls sie unterwegs ist. */
  const cancel = useCallback(() => {
    if (!journey.current) return;
    stop();
    events.current.onBack();
  }, [stop]);

  /** Rennt los zum freien Platz, falls sie auf der Straße steht. */
  const run = useCallback(() => {
    const trip = journey.current;
    if (trip?.phase !== 'landed' || !layer.current) return;
    if (prefersReducedMotion()) {
      stop();
      events.current.onArrived();
      return;
    }
    trip.phase = 'running';
    trip.stopRunning = sprint(layer.current);
  }, [layer, stop]);

  /** Für das Element mit der Figur im Schaufenster. */
  const handle = useMemo(
    () => ({
      onPointerDown(event: PointerEvent<HTMLElement>) {
        // Sonst zieht man die ganze Straße mit.
        event.stopPropagation();
        if (event.button !== 0 || journey.current) return;
        press.current = { x: event.clientX, y: event.clientY };
        event.currentTarget.setPointerCapture(event.pointerId);
      },
      onPointerMove(event: PointerEvent<HTMLElement>) {
        const start = press.current;
        if (!start) return;
        const hand = { x: event.clientX, y: event.clientY };
        if (journey.current) journey.current.hand = hand;
        else if (
          events.current.movable &&
          Math.hypot(hand.x - start.x, hand.y - start.y) > TAP_TOLERANCE
        ) {
          grab(event.currentTarget.getBoundingClientRect(), hand);
        }
      },
      onPointerUp(event: PointerEvent<HTMLElement>) {
        if (!press.current) return;
        press.current = null;
        if (journey.current) {
          letGo(cabinOf(event.currentTarget));
        } else {
          const { top, height } = event.currentTarget.getBoundingClientRect();
          events.current.onTap((event.clientY - top) / height);
        }
      },
      onPointerCancel(event: PointerEvent<HTMLElement>) {
        press.current = null;
        letGo(cabinOf(event.currentTarget));
      },
    }),
    [grab, letGo],
  );

  return { handle, run, cancel };
}

export type TravellerHandle = ReturnType<typeof useTraveller>['handle'];
