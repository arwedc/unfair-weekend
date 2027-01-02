import {
  COUCH,
  DOOR,
  minuteAt,
  MOMENTS,
  PERSON_HEIGHT,
  smooth,
  SPOT,
  UP,
  type Moment,
} from './moments';

/**
 * Wie die Figur von der Couch zum freien Platz kommt. Reine Rechnung ohne Browser: `advance` bringt
 * sie ein Stück weiter, `stanceOf` sagt, wie sie dabei aussieht, `viewOf` was daneben zu sehen ist.
 */
export interface Walker {
  /** `rising` springt von der Couch auf, `settling` lässt sich wieder fallen. */
  phase: 'lying' | 'rising' | 'walking' | 'settling';
  /** Auf der Couch: wie weit hochgezogen. Bei 1 springt sie auf. */
  pull: number;
  x: number;
  /** Einheiten je Sekunde, nach links negativ. */
  speed: number;
  facing: 'left' | 'right';
  /** Stelle im Schritt, als Winkel. */
  step: number;
  /** Sekunden in dieser Phase. */
  age: number;
  /** Sekunden unter dem Scanner. Ab `SCAN_SECONDS` darf sie hinein. */
  scan: number;
}

export type Wish =
  /** Jemand zieht: `x` ist die Hand in der Szene, `drag` ihr Weg nach rechts seit dem Greifen. */
  | { by: 'hand'; x: number; drag: number }
  /** Läuft allein zu einem der Momente und bleibt dort. */
  | { by: 'feet'; to: Moment };

export const LYING: Walker = {
  phase: 'lying',
  pull: 0,
  x: COUCH,
  speed: 0,
  facing: 'right',
  step: 0,
  age: 0,
  scan: 0,
};

/** So weit muss man ziehen, bis sie aufsteht, in Einheiten der Szene. */
export const PULL_DISTANCE = 84;
/** Links davon setzt sie sich wieder hin. */
const NEAR_COUCH = 232;
export const RISE_SECONDS = 0.62;
/** Nach dem Aufstehen bleibt sie kurz stehen, damit man den Code sieht. */
export const CODE_SECONDS = 1.15;
export const SCAN_SECONDS = 1.05;
/** Einheiten je Sekunde: von allein, zurück nach Hause und an der Hand. */
const PACE = 215;
const WAY_BACK = 900;
const RUN = 560;

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
const mix = (from: number, to: number, t: number) => from + (to - from) * t;

/** Wie die Figur an der Stelle `moment` steht, ohne den Weg dorthin (bei wenig Bewegung). */
export function walkerAt(moment: Moment): Walker {
  if (moment === 0) return LYING;
  return {
    ...LYING,
    phase: 'walking',
    x: MOMENTS[moment].x,
    age: CODE_SECONDS,
    scan: moment > 1 ? SCAN_SECONDS : 0,
  };
}

/** Bringt die Figur `seconds` weiter in Richtung `wish`. */
export function advance(walker: Walker, wish: Wish, seconds: number): Walker {
  const older = { ...walker, age: walker.age + seconds };
  switch (walker.phase) {
    case 'lying':
      return lie(older, wish, seconds);
    case 'rising':
      return older.age < RISE_SECONDS ? older : { ...older, phase: 'walking', x: UP, age: 0 };
    case 'settling':
      return older.age < RISE_SECONDS ? older : LYING;
    case 'walking':
      return walk(older, wish, seconds);
  }
}

function lie(walker: Walker, wish: Wish, seconds: number): Walker {
  const rise: Walker = { ...walker, phase: 'rising', facing: 'right', age: 0 };
  if (wish.by === 'hand') {
    const pull = Math.max(0, wish.drag / PULL_DISTANCE);
    return pull >= 1 ? { ...rise, pull: 1 } : { ...walker, pull };
  }
  if (wish.to > 0) return rise;
  // Losgelassen: sinkt zurück ins Kissen.
  const pull = walker.pull * Math.exp(-seconds * 8);
  return { ...walker, pull: pull < 0.004 ? 0 : pull };
}

function walk(walker: Walker, wish: Wish, seconds: number): Walker {
  const byHand = wish.by === 'hand';
  const home = byHand ? wish.x < NEAR_COUCH : wish.to === 0;
  if (home && walker.x <= UP + 1) {
    return { ...walker, phase: 'settling', x: UP, speed: 0, facing: 'left', age: 0, scan: 0 };
  }
  if (!byHand && wish.to > 1 && walker.x === UP && walker.age < CODE_SECONDS) {
    return { ...walker, speed: 0 };
  }

  // Ohne Code kommt niemand hinein: An der Tür geht es erst nach dem Scannen weiter.
  const scanned = walker.scan >= SCAN_SECONDS;
  const goal = clamp(byHand ? wish.x : MOMENTS[wish.to].x, UP, scanned ? SPOT : DOOR);
  const atDoor = !scanned && walker.x === DOOR && goal === DOOR;
  if (atDoor) return { ...walker, speed: 0, facing: 'right', scan: walker.scan + seconds };

  const rest = goal - walker.x;
  if (rest === 0) return walker.speed === 0 ? walker : { ...walker, speed: 0 };
  const top = byHand ? RUN : home ? WAY_BACK : PACE;
  const wanted = clamp(rest * 7, -top, top);
  const speed = walker.speed + (wanted - walker.speed) * Math.min(1, seconds * 14);
  const way = speed * seconds;
  const arrived =
    Math.abs(rest) < 0.8 || (Math.sign(way) === Math.sign(rest) && Math.abs(way) >= Math.abs(rest));
  const x = arrived ? goal : walker.x + way;
  return {
    ...walker,
    x,
    speed: arrived ? 0 : speed,
    facing: Math.abs(speed) < 24 ? walker.facing : speed < 0 ? 'left' : 'right',
    step: walker.step + (Math.abs(way) / (strideAt(speed) * PERSON_HEIGHT)) * Math.PI,
    scan: x < DOOR - 40 ? 0 : walker.scan,
  };
}

/** Steht still und will nirgends mehr hin. Dann braucht es keine weiteren Bilder. */
export function isResting(walker: Walker, wish: Wish): boolean {
  if (wish.by === 'hand') return false;
  if (wish.to === 0) return walker.phase === 'lying' && walker.pull === 0;
  return (
    walker.phase === 'walking' &&
    walker.speed === 0 &&
    walker.x === MOMENTS[wish.to].x &&
    (wish.to === 1 || walker.scan >= SCAN_SECONDS)
  );
}

// ---------------------------------------------------------------------------
// Aussehen
// ---------------------------------------------------------------------------

/** 0 beim Gehen, 1 beim Rennen. */
const hurry = (speed: number) => clamp((Math.abs(speed) - 130) / 330, 0, 1);
/** Länge eines Schritts als Anteil der Körpergröße, wie bei den Leuten in der Schlange. */
const strideAt = (speed: number) => mix(0.25, 0.46, hurry(speed));

export interface Stance {
  /** Mitte der Figur. */
  x: number;
  /** Füße über dem Boden, liegend darunter: Dann zählt die Hüfte. */
  y: number;
  /** Drehung um die Hüfte in Grad. */
  turn: number;
  /** Drehung der Glieder in Grad. */
  limbs: Record<'head' | 'arm' | 'armBack' | 'leg' | 'legBack', number>;
}

/** Auf der Couch, `pull` von 0 bis 1 hochgezogen. */
function lyingStance(pull: number): Stance {
  // Erst gibt sie leicht nach, dann wird es zäh.
  const give = 1 - Math.exp(-2.4 * pull);
  return {
    x: COUCH + 9 * give,
    y: -16 + 5 * give,
    turn: mix(-56, -34, give),
    limbs: {
      head: mix(26, -22, give),
      arm: mix(6, -26, give),
      armBack: mix(30, -74, give),
      leg: mix(-36, -52, give),
      legBack: mix(-32, -50, give),
    },
  };
}

/** Zwischen Couch und Stand im Bogen über die Armlehne, `t` von 0 bis 1. */
function hopStance(from: Stance, t: number): Stance {
  const way = smooth(t);
  const air = 4 * t * (1 - t);
  const limb = (name: keyof Stance['limbs'], up: number) =>
    mix(from.limbs[name], 0, way) + up * air;
  return {
    x: mix(from.x, UP, way),
    y: mix(from.y, 0, way) + 54 * air,
    turn: mix(from.turn, 0, smooth(t * 1.25)) + 7 * Math.sin(Math.PI * way) * way,
    limbs: {
      head: limb('head', -10),
      arm: limb('arm', -64),
      armBack: limb('armBack', -88),
      leg: limb('leg', -30),
      legBack: limb('legBack', 14),
    },
  };
}

export function stanceOf(walker: Walker): Stance {
  switch (walker.phase) {
    case 'lying':
      return lyingStance(walker.pull);
    case 'rising':
      return hopStance(lyingStance(walker.pull), walker.age / RISE_SECONDS);
    case 'settling':
      return hopStance(lyingStance(0), 1 - walker.age / RISE_SECONDS);
    case 'walking': {
      const fast = hurry(walker.speed);
      // Aus dem Stand kommen die Beine erst mit dem Tempo in Gang.
      const effort = Math.min(1, Math.abs(walker.speed) / 90);
      const swing = Math.sin(walker.step) * effort;
      const holding = walker.scan > 0 && walker.scan < SCAN_SECONDS ? 1 : 0;
      return {
        x: walker.x,
        y: Math.abs(Math.sin(walker.step)) * effort * mix(2, 6, fast),
        turn: effort * mix(1, 7, fast),
        limbs: {
          head: -3 * fast,
          arm: -10 * holding + swing * mix(3, 12, fast),
          armBack: swing * mix(14, 44, fast),
          leg: swing * mix(18, 38, fast),
          legBack: -swing * mix(18, 38, fast),
        },
      };
    }
  }
}

/** Was neben der Figur zu sehen ist. Ändert sich nur ein paarmal am Abend. */
export interface View {
  moment: Moment;
  minute: number;
  /** Das Angebot, umgedreht der Code, danach steckt er im Handy der Figur. */
  card: 'offer' | 'code' | 'away';
  scanning: boolean;
  /** Steht in der Küche und hat die Schürze an. */
  cooking: boolean;
}

export function viewOf(walker: Walker): View {
  const { phase, x, scan } = walker;
  if (phase === 'lying' || phase === 'settling') {
    return { moment: 0, minute: minuteAt(COUCH), card: 'offer', scanning: false, cooking: false };
  }
  return {
    moment: x >= SPOT ? 3 : x >= DOOR ? 2 : 1,
    minute: minuteAt(Math.max(UP, x)),
    card: x < UP + 26 ? 'code' : 'away',
    scanning: scan > 0.25 && x < DOOR + 60,
    cooking: x > SPOT - 40,
  };
}
