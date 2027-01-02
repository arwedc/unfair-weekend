import type { ComponentProps, CSSProperties, ReactNode } from 'react';
import { ROOMS as DRAWN } from '@/components/figures/figures.generated';
import { PALETTE } from '@/components/figures/people.generated';
import { LIFTED, ROOM_WIDTH, SPOTS, type RoomName } from '@/lib/visit/rooms';
import { FreeSpot } from '../free-spot';
import { Clay } from './clay';
import { at, Guest, Layer, PERSON_SIZE, Piece, units } from './scene';
import styles from './visit.module.css';

type Color = keyof typeof PALETTE;

/** Farbe der Wand und der Klingel. Auf `dark` steht helle Schrift. */
export const WALLS: Record<RoomName, { color: Color; dark?: boolean }> = {
  pottery: { color: 'sky' },
  bouldering: { color: 'leaf' },
  tapas: { color: 'coral' },
  concert: { color: 'blueDeep', dark: true },
  paddling: { color: 'butter' },
};

/** Sitzt im Kanu und hält ein Paddel. */
const ROWING = { leg: -84, legBack: -80, arm: -60, armBack: -66 };

/** So steht, sitzt oder hängt die eigene Figur an ihrem Platz. */
const OWN: Record<RoomName, Omit<ComponentProps<typeof Guest>, 'x' | 'figure'>> = {
  pottery: {
    apron: true,
    stance: { arm: -68, armBack: -80, head: 8 },
    className: styles.knead,
  },
  bouldering: {
    lean: -8,
    stance: { arm: -128, armBack: -150, head: -16, leg: -52, legBack: 16 },
    className: styles.climb,
  },
  tapas: { tool: 'glass', stance: { arm: -14 }, className: styles.toast },
  concert: { stance: { arm: -150, armBack: -164, head: -10 }, className: styles.jump },
  paddling: { holding: true, stance: ROWING, className: styles.row },
};

/** Der freie Platz im Raum. Sobald die eigene Figur ankommt, landet sie genau dort. */
export function OwnSpot({
  room,
  figure,
}: {
  room: RoomName;
  /** Aussehen der eigenen Figur, `null` solange der Platz frei ist. */
  figure: string | null;
}) {
  const { x, y, hop } = SPOTS[room];
  return figure ? (
    <div
      data-own
      className={`absolute inset-0 ${styles.land}`}
      style={{ ['--hop' as string]: units(-hop) }}
    >
      <Guest x={x} y={y} figure={figure} {...OWN[room]} />
    </div>
  ) : (
    <div className="absolute -translate-x-1/2" style={{ ...at(x, y), ...PERSON_SIZE }}>
      <FreeSpot line="stroke-ink" className="h-full" />
    </div>
  );
}

interface SceneProps {
  own: ReactNode;
  /** Drinnen ist etwas los. Sonst steht alles still. */
  live: boolean;
}

function Pottery({ own, live }: SceneProps) {
  return (
    <Layer>
      <Piece piece={DRAWN.pottery.back} />
      <Guest
        x={104}
        figure="0112020"
        category="kreativ_workshops"
        apron
        stance={{ arm: -8 }}
        className={styles.paint}
      />
      <Guest x={482} figure="3052161" mirrored apron className={styles.nod} />
      <Clay x={362} y={121} live={live} />
      {own}
    </Layer>
  );
}

function Bouldering({ own }: SceneProps) {
  return (
    <Layer>
      <Piece piece={DRAWN.bouldering.back} />
      <Guest x={30} figure="2040300" className={styles.nod} />
      <Piece piece={DRAWN.bouldering.mat} />
      <Guest
        x={134}
        figure="0031423"
        stance={{ arm: -118, armBack: -100, head: -14 }}
        className={styles.spot}
      />
      {own}
    </Layer>
  );
}

function Tapas({ own }: SceneProps) {
  const stance = { arm: -14 };
  return (
    <>
      <Layer>
        <Piece piece={DRAWN.tapas.back} />
        <Guest x={50} figure="0062050" tool="glass" stance={stance} className={styles.toast} />
        <Guest x={164} figure="0213163" tool="glass" stance={stance} className={styles.toast} />
        <Guest
          x={396}
          figure="0120042"
          mirrored
          tool="glass"
          stance={stance}
          className={styles.toast}
        />
        <Guest
          x={508}
          figure="0052231"
          mirrored
          tool="glass"
          stance={stance}
          className={styles.toast}
        />
        {own}
      </Layer>
      <Layer over>
        <Piece piece={DRAWN.tapas.table} />
      </Layer>
    </>
  );
}

function Concert({ own }: SceneProps) {
  return (
    <>
      <Layer>
        <Beam x={462} color="butter" turn={9} />
        <Beam x={120} color="sky" turn={-9} />
        <Piece piece={DRAWN.concert.back} />
        <Guest
          x={498}
          y={92}
          figure="0132120"
          mirrored
          guitar
          stance={{ arm: 12, armBack: -66, head: -8 }}
          className={styles.strum}
        />
        <Guest x={10} figure="0062050" stance={{ arm: -150 }} className={styles.jump} />
        <Guest
          x={104}
          y={26}
          figure="0213163"
          stance={{ arm: -150, armBack: -164, head: -10 }}
          className={styles.jump}
        />
        <Guest x={196} figure="0120042" stance={{ armBack: -160 }} className={styles.jump} />
        {own}
      </Layer>
      <Layer over>
        <Piece piece={DRAWN.concert.crowd} className={styles.jump} />
      </Layer>
    </>
  );
}

/** Lichtkegel von der Decke, schwenkt um `turn` Grad hin und her. */
function Beam({ x, color, turn }: { x: number; color: Color; turn: number }) {
  return (
    <svg
      viewBox="-150 0 300 760"
      className={`absolute top-0 origin-top -translate-x-1/2 ${styles.sweep}`}
      style={
        {
          left: at(x).left,
          width: units(300),
          height: units(760),
          '--turn': `${turn}deg`,
        } as CSSProperties
      }
    >
      <path d="M-14 0H14L150 760H-150Z" fill={PALETTE[color]} fillOpacity=".17" />
    </svg>
  );
}

/** So breit ist das Ufer, danach wiederholt es sich. */
const BANK = 840;
const WAVE = 96;
/** Zieht um so viele Einheiten nach links vorbei und fängt dann unbemerkt von vorn an. */
const passing = (length: number, seconds: number): CSSProperties => ({
  ['--pass' as string]: units(-length),
  animationDuration: `${seconds}s`,
});

function Paddling({ own }: SceneProps) {
  const { skyline, bank, canoe, waves, ripples, duck, paddle } = DRAWN.paddling;
  return (
    <>
      <Layer>
        <span
          className="absolute -translate-x-1/2 rounded-full"
          style={{
            ...at(420, 178),
            width: units(168),
            height: units(168),
            background: PALETTE.coral,
          }}
        />
        <Piece piece={skyline} x={-100} y={138} />
        {[0, 1].map((copy) => (
          <Piece
            key={copy}
            piece={bank}
            x={copy * BANK - 140}
            y={112}
            className={styles.pass}
            style={passing(BANK, 60)}
          />
        ))}
        <span
          className="absolute inset-x-[-50%] bottom-0"
          style={{ height: units(122), background: PALETTE.blueLight }}
        />
        <div className={`absolute inset-0 ${styles.rock}`}>
          <Guest x={214} y={-36} figure="0033013" holding stance={ROWING} className={styles.row} />
          {own}
        </div>
      </Layer>
      <Layer over>
        <div className={`absolute inset-0 ${styles.rock}`}>
          <Piece piece={canoe} />
          <Piece piece={paddle} x={240} y={118} className={styles.paddle} />
          <Piece piece={paddle} x={398} y={118} className={styles.paddle} />
        </div>
      </Layer>
      <Layer>
        <Piece piece={waves} className={styles.pass} style={passing(WAVE, 5)} />
        <Piece piece={duck} x={40} y={112} className={styles.bob} />
        <Piece piece={ripples} className={styles.pass} style={passing(WAVE, 3.4)} />
      </Layer>
    </>
  );
}

const SCENES: Record<RoomName, (props: SceneProps) => ReactNode> = {
  pottery: Pottery,
  bouldering: Bouldering,
  tapas: Tapas,
  concert: Concert,
  paddling: Paddling,
};

/** Ein Raum, in dem gerade ein Abend im Gang ist, hinter der Tür oder im ganzen Haus. */
export function Room({ room, ...scene }: SceneProps & { room: RoomName }) {
  const Scene = SCENES[room];
  return (
    <div
      aria-hidden
      className={styles.room}
      style={
        {
          '--wall': PALETTE[WALLS[room].color],
          '--spot': SPOTS[room].x - ROOM_WIDTH / 2,
          '--lifted': LIFTED[room] ?? 0,
        } as CSSProperties
      }
    >
      <Layer>
        <span className={styles.wall} />
      </Layer>
      <Scene {...scene} />
    </div>
  );
}
