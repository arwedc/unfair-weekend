'use client';

import { useCallback, useEffect, useImperativeHandle, useRef, useState, type Ref } from 'react';
import { useT } from '@/lib/i18n/context';
import { handsFree } from '@/lib/queue/look';
import { prefersReducedMotion } from '@/lib/queue/moves';
import { useOnScreen } from '@/lib/use-on-screen';
import { ROOMS, type RoomName } from '@/lib/visit/rooms';
import { useVisit } from '@/lib/visit/use-visit';
import { Person } from '../person';
import { HouseWall, OpeningSign, PartnerSticker, SILHOUETTE } from '../shop';
import { SpeechBubble } from '../speech-bubble';
import { Bells } from './bells';
import { Door } from './door';
import { Inside } from './inside';
import { OwnSpot, Room } from './rooms';
import { PERSON_SIZE } from './scene';
import styles from './visit.module.css';

export interface DoorShopHandle {
  /** Die Kamera fährt weiter. Dann ist auch drinnen niemand mehr. */
  close: () => void;
}

/** So lange steht die Tür offen, bis reihum die nächste drankommt. */
const ROUND_MS = 4200;

/**
 * Der Laden vor dem Start. Hinter der Tür ist immer gerade irgendein Abend im Gang, und ein Platz
 * ist frei. Man klingelt, die eigene Figur rennt hinein und steht mittendrin.
 */
export function DoorShop({
  ref,
  launchAt,
  partners,
  serverNow,
  figure,
  own,
  away,
  active,
  onVisit,
  onJoin,
  className = '',
}: {
  ref?: Ref<DoorShopHandle>;
  launchAt: string | null;
  partners: number | null;
  serverNow: number;
  /** Aussehen der eigenen Figur. */
  figure: string;
  /** Hat schon einen Platz in der Schlange. */
  own: boolean;
  /** Die Figur ist gerade anderswo, unterwegs in die Schlange oder schon dort. */
  away: boolean;
  /** Man steht am Laden. Sonst bleibt die Tür, wie sie ist. */
  active: boolean;
  onVisit: (inside: boolean) => void;
  /** Will sich anstellen. `from` ist die Stelle, an der die Figur gerade steht. */
  onJoin: (from: DOMRect) => void;
  className?: string;
}) {
  const { t } = useT();
  const m = t.start.visit;
  const house = useRef<HTMLDivElement>(null);
  const home = useRef<HTMLDivElement>(null);
  const walker = useRef<HTMLDivElement>(null);
  const bells = useRef<HTMLUListElement>(null);
  const headline = useRef<HTMLHeadingElement>(null);
  const person = handsFree(figure);
  const { visit, show, next, ring, leave } = useVisit({ house, home, walker });
  const { room, door, figure: where } = visit;
  const inside = door === 'inside';
  const seen = useOnScreen(house, 0.3);
  const atDoor = useOnScreen(bells, 0.6);

  const [hovered, setHovered] = useState<RoomName | null>(null);
  /** Wo es gerade geklingelt hat, bis man drinnen ist. */
  const [rung, setRung] = useState<RoomName | null>(null);
  const enter = (to: RoomName) => {
    setHovered(null);
    setRung(to);
    ring(to);
    onVisit(true);
  };
  const goOut = useCallback(
    (gone = false) => {
      setRung(null);
      leave(gone);
      onVisit(false);
    },
    [leave, onVisit],
  );

  useImperativeHandle(ref, () => ({ close: () => goOut(true) }), [goOut]);

  // --- Reihum geht die Tür auf, bis jeder Raum einmal dran war --------------
  const [rounds, setRounds] = useState(0);
  const waiting = active && atDoor && !inside && where === 'home' && !hovered;
  const turning = waiting && rounds < ROOMS.length;
  useEffect(() => {
    if (!turning || prefersReducedMotion()) return;
    const timer = setTimeout(() => {
      next();
      setRounds((count) => count + 1);
    }, ROUND_MS);
    return () => clearTimeout(timer);
  }, [next, rounds, turning]);

  // --- Fokus: hinein auf die Überschrift, hinaus wieder auf die Klingel ------
  const before = useRef(inside);
  useEffect(() => {
    if (before.current === inside) return;
    before.current = inside;
    if (inside) headline.current?.focus({ preventScroll: true });
    else if (active) {
      bells.current
        ?.querySelector<HTMLElement>(`[data-room="${room}"]`)
        ?.focus({ preventScroll: true });
    }
  }, [active, inside, room]);

  const live = seen && (inside || where === 'moving' || hovered !== null || turning);

  return (
    <div
      ref={house}
      data-door={door}
      data-live={live || undefined}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && inside) goOut();
      }}
      className={`relative ${styles.house} ${className}`}
    >
      <HouseWall />
      <Room
        room={room}
        live={live}
        own={<OwnSpot room={room} figure={where === 'inside' && !away ? person : null} />}
      />
      <div className={`${styles.clip} ${SILHOUETTE}`}>
        <div
          className={`absolute inset-0 flex flex-col px-[6.5%] pt-[6%] text-ink ${styles.front}`}
        >
          <OpeningSign launchAt={launchAt} serverNow={serverNow} />
          <Door>
            {rung ? (
              <SpeechBubble
                className={`w-max bg-surface-default text-[0.9375rem] [--bubble:var(--color-surface-default)] motion-safe:animate-pop @lg:px-4 @lg:text-title3 ${styles.call}`}
              >
                {m.enter}
              </SpeechBubble>
            ) : door === 'ajar' && turning ? (
              <SpeechBubble
                key={room}
                className={`w-max bg-surface-default text-[0.9375rem] [--bubble:var(--color-surface-default)] @lg:px-4 @lg:text-title3 ${styles.call} ${styles.shout}`}
              >
                {m.rooms[room].call}
              </SpeechBubble>
            ) : null}
          </Door>
          <div className={styles.beside}>
            <div className="relative flex flex-1 shrink-0 justify-center">
              <div
                ref={home}
                className={`aspect-[3/8] h-(--ph) ${where === 'home' && !away ? '' : 'invisible'}`}
              >
                <Person figure={person} className="h-full" />
              </div>
              {where === 'home' && !away ? (
                <SpeechBubble
                  tail={64}
                  className="absolute bottom-[calc(100%+1.25rem)] right-1 w-max max-w-28 bg-surface-default text-[0.9375rem] [--bubble:var(--color-surface-default)] motion-safe:animate-pop @lg:max-w-38 @lg:px-4 @lg:text-title3"
                >
                  {m.ask}
                </SpeechBubble>
              ) : null}
            </div>
            <div className="mb-[clamp(0.75rem,calc(9svh-2.5rem),3rem)] shrink-0">
              <Bells
                ref={bells}
                lit={door === 'closed' ? null : room}
                ringing={rung}
                onRing={enter}
                onPeek={(to) => {
                  setHovered(to);
                  if (to) show(to);
                }}
              />
            </div>
          </div>
        </div>
      </div>
      <div
        ref={walker}
        data-walker
        aria-hidden
        className={`group pointer-events-none absolute bottom-0 left-0 aspect-[3/8] origin-bottom -translate-x-1/2 ${styles.walker} ${
          where === 'moving' ? '' : 'invisible'
        }`}
        style={PERSON_SIZE}
      >
        <div className="h-full group-data-[facing=left]:-scale-x-100">
          <Person figure={person} className="h-full" />
        </div>
      </div>
      {inside ? (
        <Inside
          ref={headline}
          room={room}
          own={own}
          onLeave={() => goOut()}
          onJoin={() => {
            const her = where === 'inside' ? '[data-own] svg' : '[data-walker] svg';
            const from = house.current?.querySelector(her)?.getBoundingClientRect();
            goOut(true);
            if (from) onJoin(from);
          }}
        />
      ) : null}
      <PartnerSticker partners={partners} className={styles.sticker} />
    </div>
  );
}
