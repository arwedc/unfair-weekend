'use client';

import { useCallback, useEffect, useRef, type RefObject } from 'react';
import { bounce, pose, sprint } from './moves';
import { fall, resting, type Body } from './ragdoll';

/** Um diesen Punkt dreht sich die Figur in der Luft: am Kragen, als Anteil ihrer Breite und Höhe. */
const COLLAR = { x: 0.5, y: 0.27 };
/** Pixel in der Sekunde. */
const RUN_SPEED = 560;
/** Schwung beim Sprung aus dem Schaufenster, nach links zur Schlange und nach oben. */
const LEAP = { vx: -190, vy: -820, angle: -0.35 };
/** So schnell wächst sie dabei auf die Größe der anderen. */
const GROWTH = 5;
/** So viel größer ist sie beim Rennen, denn sie läuft vor den anderen vorbei. */
const CLOSER = 0.14;

const toDegrees = (radians: number) => (radians * 180) / Math.PI;

interface Journey {
  phase: 'leaping' | 'landed' | 'running';
  body: Body;
  scale: number;
  width: number;
  height: number;
  /** Wie weit sie vor den anderen läuft, 0 bis 1. */
  front: number;
  /** Uhrzeit beim Absprung und beim letzten Bild. */
  since: number;
  last: number;
  stopRunning?: () => void;
}

/**
 * Die eigene Figur auf dem Weg vom Schaufenster in die echte Schlange: Sie springt heraus, landet auf
 * der Straße und rennt von dort zum freien Platz.
 *
 * `layer` ist eine feste Ebene über der Seite mit einer `Person` darin. React zeichnet dabei nichts
 * neu, die Lage kommt mit jedem Bild direkt an das Element.
 */
export function useTraveller({
  layer,
  spot,
  cameraLeft,
  onBack,
  onLanded,
  onArrived,
}: {
  layer: RefObject<HTMLElement | null>;
  /** Der freie Platz. Seine Unterkante ist der Boden, seine Höhe die Größe der Leute. */
  spot: RefObject<HTMLElement | null>;
  /** So viele Pixel fährt die Kamera noch, bis der freie Platz an seiner Stelle ist. */
  cameraLeft: () => number;
  /** Abgebrochen, sie steht wieder im Schaufenster. */
  onBack: () => void;
  /** Auf der Straße gelandet, `x` ist die Stelle im Fenster des Browsers. */
  onLanded: (x: number) => void;
  onArrived: () => void;
}) {
  const journey = useRef<Journey | null>(null);
  const frame = useRef(0);
  const events = useRef({ cameraLeft, onBack, onLanded, onArrived });
  useEffect(() => {
    events.current = { cameraLeft, onBack, onLanded, onArrived };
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
      trip.last = now;
      const standing = goal.bottom - (1 - COLLAR.y) * trip.height;

      if (trip.phase === 'leaping') {
        trip.body = fall(trip.body, seconds);
        trip.scale += (1 - trip.scale) * Math.min(1, seconds * GROWTH);
        const edge = trip.width;
        trip.body.x = Math.min(window.innerWidth - edge, Math.max(edge, trip.body.x));
        const wave = 22 * Math.sin(((now - trip.since) / 1000) * 24);
        pose(element, {
          arm: -120 + wave,
          armBack: -140 - wave,
          leg: -16,
          legBack: 18,
          head: -toDegrees(trip.body.angle) * 0.35,
        });
        if (trip.body.vy > 0 && trip.body.y >= standing) {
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

  /** Springt aus dem Schaufenster. `from` ist die Stelle, an der sie dort gerade steht. */
  const leap = useCallback(
    (from: DOMRect) => {
      const element = layer.current;
      const height = spot.current?.getBoundingClientRect().height;
      if (!element || !height) return;
      stop();
      const now = performance.now();
      const collar = {
        x: from.left + COLLAR.x * from.width,
        y: from.top + COLLAR.y * from.height,
      };
      journey.current = {
        phase: 'leaping',
        body: { ...resting(collar), ...LEAP },
        scale: from.height / height,
        height,
        width: (from.width / from.height) * height,
        front: 0,
        since: now,
        last: now,
      };
      element.style.height = `${height}px`;
      element.dataset.facing = 'left';
      tick(now);
      element.style.visibility = 'visible';
    },
    [layer, spot, stop, tick],
  );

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
    trip.phase = 'running';
    trip.stopRunning = sprint(layer.current);
  }, [layer]);

  return { leap, run, cancel };
}
