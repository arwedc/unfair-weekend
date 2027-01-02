import type { Ref } from 'react';
import { PALETTE } from '@/components/figures/people.generated';
import { useT } from '@/lib/i18n/context';
import { ROOMS, type RoomName } from '@/lib/visit/rooms';
import { WALLS } from './rooms';
import styles from './visit.module.css';

/** Klingelschild neben der Tür. Jede Klingel hat die Farbe ihres Raums. */
export function Bells({
  ref,
  lit,
  ringing,
  onRing,
  onPeek,
}: {
  ref: Ref<HTMLUListElement>;
  /** Wessen Tür gerade offen steht. */
  lit: RoomName | null;
  /** Hier hat es eben geklingelt. */
  ringing: RoomName | null;
  onRing: (room: RoomName) => void;
  /** Mit der Maus darauf oder wieder weg (`null`): Die Tür geht schon mal auf. */
  onPeek: (room: RoomName | null) => void;
}) {
  const { t } = useT();
  const m = t.start.visit;
  return (
    <ul
      ref={ref}
      role="list"
      aria-label={m.ask}
      className="rounded-xl rounded-tr-arc-sm bg-surface-default p-1.5 pt-3 lg:p-2 lg:pt-4"
    >
      {ROOMS.map((room) => {
        const name = m.rooms[room].bell;
        return (
          <li key={room}>
            <button
              type="button"
              data-room={room}
              aria-label={m.ring(name)}
              onClick={() => onRing(room)}
              onPointerEnter={(event) => {
                if (event.pointerType === 'mouse') onPeek(room);
              }}
              onPointerLeave={(event) => {
                if (event.pointerType === 'mouse') onPeek(null);
              }}
              className={`group flex h-9.5 w-full items-center justify-between gap-1.5 rounded-full pl-2 pr-1 sm:gap-2 sm:pl-2.5 sm:pr-1.5 text-footnote font-bold text-ink transition-colors hover:bg-ink hover:text-text-inverse lg:h-[clamp(2rem,5.2svh,2.625rem)] lg:gap-5 lg:pl-3.5 lg:pr-2 lg:text-callout ${
                lit === room ? 'bg-sand-100' : ''
              }`}
            >
              {name}
              <span
                aria-hidden
                className={`${styles.bell} ${ringing === room ? styles.ringing : ''}`}
                style={{ backgroundColor: PALETTE[WALLS[room].color] }}
              />
            </button>
          </li>
        );
      })}
    </ul>
  );
}
