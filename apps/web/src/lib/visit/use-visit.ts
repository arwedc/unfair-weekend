'use client';

import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import { bounce, pose, prefersReducedMotion } from '@/lib/queue/moves';
import { hopFrames, type Hop, type Position } from './hops';
import { FIRST_ROOM, nextRoom, PERSON_HEIGHT, ROOM_WIDTH, SPOTS, type RoomName } from './rooms';

export interface Visit {
  /** Der Raum hinter der Tür. */
  room: RoomName;
  /** `ajar` steht offen, man schaut von draußen hinein. Bei `inside` ist auch die Kamera drinnen. */
  door: 'closed' | 'ajar' | 'inside';
  /** Die eigene Figur: vor der Tür, unterwegs oder an ihrem Platz im Raum. */
  figure: 'home' | 'moving' | 'inside';
}

/** So lange ist die Tür zu, wenn dahinter der Raum wechselt. In Millisekunden, wie alles hier. */
const SHUT = 210;
/**
 * Der Weg hinein: klingeln, in die Tür hüpfen und mit der Kamera weiter in den Raum. Bei `top` ist
 * sie ganz oben, dort übernimmt der Raum und lässt sie in `LAND` auf ihren Platz fallen. So landet sie
 * hinter dem gedeckten Tisch und im Kanu statt davor. Siehe auch `visit.module.css`.
 */
const IN = { ring: 220, door: 600, top: 1300 };
const LAND = 200;
/** Der Weg hinaus: mit der Kamera zurück in die Tür, dann wieder vor die Klingeln. */
const OUT = { door: 460, home: 860 };

const LEAPING = { arm: -126, armBack: -142, leg: -24, legBack: 26, head: -8 };

const face = (person: HTMLElement, side: 'left' | 'right') => {
  person.dataset.facing = side;
};

/** Mitte des Elements ab dem linken Rand von `house`, egal wie es gerade bewegt wird. */
function centerIn(house: HTMLElement, element: HTMLElement): number {
  let x = element.offsetWidth / 2;
  for (let step: HTMLElement | null = element; step && step !== house;) {
    x += step.offsetLeft;
    step = step.offsetParent as HTMLElement | null;
  }
  return x;
}

/**
 * Der Besuch hinter der Ladentür: klingeln, hineinhüpfen, mittendrin stehen und wieder hinaus.
 * `walker` ist die Figur für den Weg. React zeichnet dabei nichts neu, und wer es sich unterwegs
 * anders überlegt, dreht genau dort um, wo sie gerade ist.
 */
export function useVisit({
  house,
  home,
  walker,
}: {
  house: RefObject<HTMLElement | null>;
  /** Die Figur vor den Klingeln. */
  home: RefObject<HTMLElement | null>;
  /** Steht unten links im Haus, so groß wie die Leute in den Räumen. */
  walker: RefObject<HTMLElement | null>;
}) {
  const [visit, setVisit] = useState<Visit>({ room: FIRST_ROOM, door: 'ajar', figure: 'home' });
  const now = useRef(visit);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const way = useRef<Animation | null>(null);

  const change = useCallback((next: Partial<Visit>) => {
    now.current = { ...now.current, ...next };
    setVisit(now.current);
  }, []);
  const later = useCallback((delay: number, action: () => void) => {
    timers.current.push(setTimeout(action, delay));
  }, []);
  /** Bricht alles ab, was noch kommt. Die Figur bleibt, wo sie ist. */
  const halt = useCallback(() => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  }, []);
  useEffect(
    () => () => {
      halt();
      way.current?.cancel();
    },
    [halt],
  );

  /** Wohin sie springt, aus dem Layout gemessen, und wo sie gerade ist. */
  const places = useCallback(() => {
    const [box, figure, runner] = [house.current, home.current, walker.current];
    const door = box?.querySelector<HTMLElement>('[data-opening]');
    if (!box || !figure || !runner || !door) return null;
    const unit = runner.offsetHeight / PERSON_HEIGHT;
    const scale = figure.offsetHeight / runner.offsetHeight;
    /** An ihrem Platz im Raum oder `above` Einheiten darüber. */
    const inside = (room: RoomName, above = 0): Position => ({
      x: box.clientWidth / 2 + (SPOTS[room].x - ROOM_WIDTH / 2) * unit,
      y: (SPOTS[room].y + above) * unit,
      scale: 1,
    });
    const places = {
      home: { x: centerIn(box, figure), y: 0, scale },
      door: { x: centerIn(box, door), y: 0, scale },
      inside,
      height: figure.offsetHeight,
    };
    const { figure: where, room } = now.current;
    if (where === 'moving') {
      const { m41, m42, a } = new DOMMatrix(getComputedStyle(runner).transform);
      return { ...places, here: { x: m41, y: -m42, scale: a } };
    }
    return { ...places, here: where === 'inside' ? inside(room) : places.home };
  }, [home, house, walker]);

  /** Schickt die Figur los. Am Ende bleibt sie dort, bis der nächste Weg beginnt. */
  const send = useCallback(
    (from: Position, hops: readonly Hop[]) => {
      const before = way.current;
      way.current =
        walker.current?.animate(hopFrames(from, hops), {
          duration: hops.at(-1)?.until ?? 0,
          fill: 'both',
        }) ?? null;
      before?.cancel();
    },
    [walker],
  );

  /** Wechselt den Raum. Die Tür geht dafür kurz zu, damit niemand sieht, wie umgebaut wird. */
  const show = useCallback(
    (room: RoomName) => {
      const { door, figure, room: current } = now.current;
      if (figure !== 'home' || door === 'inside' || (door === 'ajar' && room === current)) return;
      halt();
      const open = () => change({ room, door: 'ajar' });
      if (prefersReducedMotion()) return open();
      change({ door: 'closed' });
      later(SHUT, open);
    },
    [change, halt, later],
  );
  const next = useCallback(() => show(nextRoom(now.current.room)), [show]);

  const ring = useCallback(
    (room: RoomName) => {
      const spots = places();
      const runner = walker.current;
      halt();
      if (!spots || !runner || prefersReducedMotion()) {
        change({ room, door: 'inside', figure: 'inside' });
        return;
      }
      const { door, figure, room: current } = now.current;
      // Der richtige Raum ist schon zu sehen, dann bleibt die Tür gleich offen.
      change({ door: door === 'ajar' && current === room ? door : 'closed', figure: 'moving' });
      later(SHUT, () => change({ room, door: 'inside' }));

      // Wer unterwegs umdreht, klingelt aus der Ferne.
      const start = figure === 'moving' ? 0 : IN.ring;
      face(runner, 'right');
      if (start > 0) pose(runner, { arm: -84, head: -6 });
      send(spots.here, [
        ...(start > 0 ? [{ to: spots.here, until: start }] : []),
        { to: spots.door, until: IN.door, rise: spots.height * 0.28 },
        { to: spots.inside(room, SPOTS[room].hop), until: IN.top, up: true },
      ]);
      later(start, () => {
        face(runner, 'left');
        pose(runner, LEAPING);
      });
      later(IN.door, () => {
        face(runner, 'right');
      });
      later(IN.top, () => {
        pose(runner);
        change({ figure: 'inside' });
      });
      later(IN.top + LAND, () => {
        const landed = house.current?.querySelector('[data-own] [data-guest]');
        if (landed) bounce(landed, 0.5);
      });
    },
    [change, halt, house, later, places, send, walker],
  );

  /** Wieder hinaus vor die Tür. `gone` heißt: ohne die Figur, sie ist schon anderswo. */
  const leave = useCallback(
    (gone = false) => {
      if (now.current.door !== 'inside') return;
      const spots = places();
      const runner = walker.current;
      halt();
      if (gone || !spots || !runner || prefersReducedMotion()) {
        change({ door: 'ajar', figure: 'home' });
        return;
      }
      change({ door: 'ajar', figure: 'moving' });
      face(runner, 'right');
      pose(runner, LEAPING);
      send(spots.here, [
        { to: spots.door, until: OUT.door, rise: spots.height * 0.34 },
        { to: spots.home, until: OUT.home, rise: spots.height * 0.28 },
      ]);
      later(OUT.home, () => {
        pose(runner);
        change({ figure: 'home' });
        if (home.current) bounce(home.current, 0.5);
      });
    },
    [change, halt, home, later, places, send, walker],
  );

  return { visit, show, next, ring, leave };
}
