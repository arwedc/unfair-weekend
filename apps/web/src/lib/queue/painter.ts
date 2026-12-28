import { PALETTE, PERSON, type SLOTS } from '@/components/figures/people.generated';
import { decodeLook, lookColors, lookParts } from './look';
import type { Square, Walker } from './snake';

/**
 * Zeichnet viele kleine Leute auf eine Leinwand. Im Schaufenster laufen bis zu fünfzig auf einmal,
 * als einzelne SVGs würde das am Handy ruckeln. Jede Haltung wird deshalb einmal gemalt und danach
 * nur noch gestempelt. Die Formen kommen aus `PeopleSprite`, das auf der Seite liegen muss.
 */
type Limb = keyof typeof PERSON.pivots;
type Pose = Partial<Record<Limb, number>>;

/** Bilder für zwei Schritte. */
const STEPS = 8;
/** So weit kommt man mit zwei Schritten, als Anteil der Größe. */
const STRIDE = 0.84;

/** Haltungen, Drehung der Glieder in Grad wie in `moves.ts`. */
const POSES = {
  stand: {},
  half: { arm: -80, armBack: -85, head: -4 },
  cheer: { arm: -152, armBack: -162, head: -9 },
  waveUp: { armBack: -152, head: -7 },
  waveDown: { armBack: -124, head: -7 },
} as const satisfies Record<string, Pose>;

const step = (index: number): Pose => {
  const swing = Math.sin((index / STEPS) * 2 * Math.PI);
  return { leg: 30 * swing, legBack: -30 * swing, arm: -12 * swing, armBack: 26 * swing };
};

/** Platz um die Zeichnung herum für Arme, Hüte und den Schatten. */
const FRAME = { left: 36, right: 48, top: 34, bottom: 8 };
/** Schatten aus Papier, als Anteil der Größe versetzt (wie `drop-shadow-ghost`). */
const GHOST = { color: 'rgb(122 74 0 / 0.2)', x: 0.036, y: -0.044 };

interface Shape {
  path: Path2D;
  /** Farbe der Person, sonst gilt `fill`. */
  slot: (typeof SLOTS)[number] | null;
  fill: string;
}

const shapes = new Map<string, readonly Shape[]>();

function shapesOf(name: string): readonly Shape[] {
  const known = shapes.get(name);
  if (known) return known;
  const found = [...document.querySelectorAll(`#q-${name} path`)].map((path): Shape => {
    const fill = path.getAttribute('fill') ?? '';
    const slot = /^var\(--q-(\w+)\)$/.exec(fill)?.[1] ?? null;
    return { path: new Path2D(path.getAttribute('d') ?? ''), slot: slot as Shape['slot'], fill };
  });
  shapes.set(name, found);
  return found;
}

/** Malt eine Person in Originalgröße, in derselben Reihenfolge wie `Person`. */
function paintPerson(ctx: CanvasRenderingContext2D, figure: string, pose: Pose): void {
  const look = decodeLook(figure);
  const parts = lookParts(look);
  const colors = lookColors(look);
  const paint = (name: string, limb?: Limb) => {
    ctx.save();
    if (limb) {
      const [x, y] = PERSON.pivots[limb];
      ctx.translate(x, y);
      ctx.rotate(((pose[limb] ?? 0) * Math.PI) / 180);
      ctx.translate(-x, -y);
    }
    for (const { path, slot, fill } of shapesOf(name)) {
      ctx.fillStyle = slot ? colors[slot] : fill;
      ctx.fill(path);
    }
    ctx.restore();
  };
  paint('armBack', 'armBack');
  paint(parts.legBack, 'legBack');
  paint(parts.leg, 'leg');
  paint(parts.top);
  paint(parts.head, 'head');
  paint(parts.arm, 'arm');
}

/** Was jemand außer Laufen gerade macht. `progress` geht von 0 bis 1. */
export interface Gesture {
  kind: 'cheer' | 'wave';
  progress: number;
}

function poseOf(walker: Walker, size: number, gesture: Gesture | null): string {
  if (walker.moving) {
    return `step${Math.floor((walker.walked / (size * STRIDE)) * STEPS) % STEPS}`;
  }
  if (!gesture) return 'stand';
  const { kind, progress } = gesture;
  if (progress < 0.1 || progress > 0.9) return 'stand';
  if (progress < 0.2 || progress > 0.78) return kind === 'cheer' ? 'half' : 'waveDown';
  if (kind === 'cheer') return 'cheer';
  return Math.floor(progress * 9) % 2 ? 'waveUp' : 'waveDown';
}

/** Höhe des Hüpfers beim Jubeln, als Anteil der Größe. */
const hopOf = (gesture: Gesture | null) =>
  gesture?.kind === 'cheer' && gesture.progress > 0.12 && gesture.progress < 0.78
    ? 0.2 * Math.sin(((gesture.progress - 0.12) / 0.66) * Math.PI)
    : 0;

export interface Painter {
  /** Muss einmal laufen, bevor etwas zu sehen ist, und wieder, wenn sich die Größe ändert. */
  resize: (square: Square) => void;
  /**
   * Zeichnet alle neu. `lead` ist die eigene Figur und trägt eine Marke, `null` lässt sie weg.
   */
  paint: (scene: {
    lead: Walker | null;
    people: readonly Walker[];
    gestureOf: (walker: Walker) => Gesture | null;
    /** Pfeil über der eigenen Figur, damit man sie im Gewimmel findet. */
    arrow: boolean;
    seconds: number;
  }) => void;
}

export function createPainter(canvas: HTMLCanvasElement): Painter | null {
  const context = canvas.getContext('2d');
  const sketch = document.createElement('canvas');
  const draft = sketch.getContext('2d');
  if (!context || !draft) return null;
  const stamps = new Map<string, HTMLCanvasElement>();
  let size = 0;
  /** Pixel des Bildschirms je CSS-Pixel. Mehr als zwei sieht man bei so kleinen Leuten nicht. */
  let ratio = 1;

  /** Pixel des Bildschirms je Einheit der Zeichnung. */
  const unit = () => (size * ratio) / PERSON.height;

  function stampOf(figure: string, pose: string, left: boolean): HTMLCanvasElement {
    const key = `${figure} ${pose} ${left}`;
    const known = stamps.get(key);
    if (known) return known;
    const scale = unit();
    const width = Math.ceil((FRAME.left + PERSON.width + FRAME.right) * scale);
    const height = Math.ceil((FRAME.top + PERSON.height + FRAME.bottom) * scale);
    const angles = pose.startsWith('step')
      ? step(Number(pose.slice(4)))
      : POSES[pose as keyof typeof POSES];
    sketch.width = width;
    sketch.height = height;
    draft?.scale(scale, scale);
    draft?.translate(FRAME.left, FRAME.top);
    if (left) {
      draft?.translate(PERSON.width, 0);
      draft?.scale(-1, 1);
    }
    if (draft) paintPerson(draft, figure, angles);
    // Der Schatten fällt immer zur selben Seite und liegt unter der ganzen Person.
    const stamp = document.createElement('canvas');
    stamp.width = width;
    stamp.height = height;
    const ink = stamp.getContext('2d');
    if (ink) {
      ink.shadowColor = GHOST.color;
      ink.shadowOffsetX = GHOST.x * size * ratio;
      ink.shadowOffsetY = GHOST.y * size * ratio;
      ink.drawImage(sketch, 0, 0);
    }
    stamps.set(key, stamp);
    return stamp;
  }

  return {
    resize(square) {
      ratio = Math.min(2, window.devicePixelRatio || 1);
      size = square.size;
      canvas.width = Math.round(square.width * ratio);
      canvas.height = Math.round(square.height * ratio);
      stamps.clear();
    },
    paint({ lead, people, gestureOf, arrow, seconds }) {
      context.setTransform(1, 0, 0, 1, 0, 0);
      context.clearRect(0, 0, canvas.width, canvas.height);
      if (lead) {
        context.fillStyle = PALETTE.gold;
        context.beginPath();
        const [x, y] = [lead.x * ratio, (lead.y - size * 0.02) * ratio];
        context.ellipse(x, y, size * 0.27 * ratio, size * 0.1 * ratio, 0, 0, 2 * Math.PI);
        context.fill();
      }
      // Wer weiter unten steht, ist näher und verdeckt die anderen.
      const everyone = [...people, ...(lead ? [lead] : [])].sort((a, b) => a.y - b.y);
      const scale = unit();
      for (const walker of everyone) {
        const gesture = gestureOf(walker);
        const lift = walker.lift + hopOf(gesture) * size;
        context.drawImage(
          stampOf(walker.figure, poseOf(walker, size, gesture), walker.left),
          Math.round(walker.x * ratio - (FRAME.left + PERSON.width / 2) * scale),
          Math.round((walker.y - lift) * ratio - (FRAME.top + PERSON.height) * scale),
        );
      }
      if (!lead || !arrow) return;
      const tip = (lead.y - size * (1.08 + 0.04 * Math.sin(seconds * 7))) * ratio;
      const half = size * 0.11 * ratio;
      context.fillStyle = PALETTE.ink;
      context.beginPath();
      context.moveTo(lead.x * ratio, tip);
      context.lineTo(lead.x * ratio - half, tip - half * 1.3);
      context.lineTo(lead.x * ratio + half, tip - half * 1.3);
      context.fill();
    },
  };
}
