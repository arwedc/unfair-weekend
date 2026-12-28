'use client';

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent,
  type RefObject,
} from 'react';
import { lightAt, SCENE_WIDTH, type Moment } from '@/lib/evening/moments';
import {
  advance,
  isResting,
  LYING,
  stanceOf,
  viewOf,
  walkerAt,
  type Stance,
  type View,
  type Walker,
  type Wish,
} from '@/lib/evening/walk';
import { bounce, pose, prefersReducedMotion } from '@/lib/queue/moves';

/** So viele Pixel darf ein Tippen verrutschen, ohne als Ziehen zu gelten. */
const TAP_TOLERANCE = 6;
/** Bei wenig Bewegung läuft niemand: Die Momente kommen nacheinander als Bilder. */
const STILL_MS = 1800;
/** So lange ruft sie, dass es fast gereicht hätte. */
const SLIPPED_MS = 1800;

/** Lage der Figur. Funktioniert schon im HTML vom Server, weil nur `--u` darin steckt. */
export const figureTransform = ({ x, y, turn }: Stance): string =>
  `translate(calc(${x.toFixed(2)} * var(--u) - 50%), calc(${(-y).toFixed(2)} * var(--u))) rotate(${turn.toFixed(2)}deg)`;

/** Am Handy passt nicht die ganze Straße ins Bild, dann fährt die Kamera mit. */
const cameraTransform = (x: number): string =>
  `translateX(calc(-1 * clamp(0px, ${x.toFixed(2)} * var(--u) - 40cqw, ${SCENE_WIDTH} * var(--u) - 100cqw)))`;

const sameView = (one: View, other: View) =>
  (Object.keys(one) as (keyof View)[]).every((key) => one[key] === other[key]);

/** Zeichnet die Figur, die Kamera und das Licht, ohne dass React etwas neu zeichnen muss. */
function paint(scene: HTMLElement, world: HTMLElement, figure: HTMLElement, walker: Walker) {
  const stance = stanceOf(walker);
  figure.style.transform = figureTransform(stance);
  figure.dataset.facing = walker.facing;
  pose(figure, stance.limbs);
  world.style.transform = cameraTransform(stance.x);
  const { dusk, red, night } = lightAt(stance.x);
  for (const layer of scene.querySelectorAll<HTMLElement>('[data-light]')) {
    if (layer.dataset.light === 'sun') layer.style.transform = `translateY(${dusk * 320}%)`;
    else {
      const strength = { red, night, day: 1 - night }[layer.dataset.light ?? ''] ?? 1;
      layer.style.opacity = strength.toFixed(3);
    }
  }
}

/** Wie die Hand die Figur gerade hält. `slipped`: losgelassen, bevor sie aufgestanden ist. */
export type Grip = 'none' | 'pulling' | 'slipped';

/**
 * Der Abend zum Anfassen: Man zieht die eigene Figur von der Couch, sie läuft der Hand nach und
 * losgelassen allein weiter bis zum freien Platz. Zurückgezogen wird es wieder Nachmittag.
 *
 * Die Bilder kommen direkt an die Elemente. React erfährt nur, was sich daneben ändert (`view`).
 */
export function useEvening({
  scene,
  world,
  figure,
}: {
  scene: RefObject<HTMLElement | null>;
  /** Die ganze Straße, fährt am Handy unter dem Ausschnitt durch. */
  world: RefObject<HTMLElement | null>;
  figure: RefObject<HTMLElement | null>;
}) {
  const [view, setView] = useState<View>(() => viewOf(LYING));
  const [grip, setGrip] = useState<Grip>('none');
  const walker = useRef<Walker>(LYING);
  const wish = useRef<Wish>({ by: 'feet', to: 0 });
  const frame = useRef(0);
  const last = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  /** Finger oder Maus auf der Figur: Anfang, jetzige Stelle und ob es schon ein Ziehen ist. */
  const press = useRef<{ x: number; y: number; nowX: number; nowY: number; dragging: boolean }>(
    null,
  );

  const show = useCallback(() => {
    if (scene.current && world.current && figure.current) {
      paint(scene.current, world.current, figure.current, walker.current);
    }
    const next = viewOf(walker.current);
    setView((before) => (sameView(before, next) ? before : next));
  }, [figure, scene, world]);

  const tick = useCallback(
    function next(now: number) {
      const seconds = Math.min(0.05, (now - last.current) / 1000);
      last.current = now;
      const hand = press.current;
      const street = world.current?.getBoundingClientRect();
      if (hand?.dragging && street) {
        const scale = SCENE_WIDTH / street.width;
        const up = Math.max(0, hand.y - hand.nowY);
        wish.current = {
          by: 'hand',
          x: (hand.nowX - street.left) * scale,
          drag: (hand.nowX - hand.x + up * 0.7) * scale,
        };
      }
      const before = walker.current;
      walker.current = advance(before, wish.current, seconds);
      if (before.phase === 'rising' && walker.current.phase === 'walking' && figure.current) {
        bounce(figure.current, 0.4);
      }
      show();
      frame.current = isResting(walker.current, wish.current) ? 0 : requestAnimationFrame(next);
    },
    [figure, show, world],
  );

  const start = useCallback(() => {
    clearTimeout(timer.current);
    if (frame.current) return;
    last.current = performance.now();
    frame.current = requestAnimationFrame(tick);
  }, [tick]);

  useEffect(
    () => () => {
      cancelAnimationFrame(frame.current);
      clearTimeout(timer.current);
    },
    [],
  );

  /** Schickt die Figur zu einem Moment. Auf dem Weg ans Ende kommt sie an allen vorbei. */
  const go = useCallback(
    (to: Moment) => {
      setGrip('none');
      wish.current = { by: 'feet', to };
      if (!prefersReducedMotion()) {
        start();
        return;
      }
      cancelAnimationFrame(frame.current);
      frame.current = 0;
      clearTimeout(timer.current);
      const jump = (moment: Moment) => {
        walker.current = walkerAt(moment);
        show();
        if (moment < to) {
          timer.current = setTimeout(() => jump((moment + 1) as Moment), STILL_MS);
        }
      };
      const { moment } = viewOf(walker.current);
      jump(to === 3 && moment < 3 ? ((moment + 1) as Moment) : to);
    },
    [show, start],
  );

  const letGo = useCallback(
    (slipped: boolean) => {
      const dragged = press.current?.dragging;
      press.current = null;
      if (!dragged) return;
      const { phase } = walker.current;
      if (phase !== 'lying' && phase !== 'settling') {
        go(3);
        return;
      }
      go(0);
      if (slipped && phase === 'lying') {
        setGrip('slipped');
        timer.current = setTimeout(() => setGrip('none'), SLIPPED_MS);
      }
    },
    [go],
  );

  /** Für das Element mit der Figur. */
  const handle = useMemo(
    () => ({
      onPointerDown(event: PointerEvent<HTMLElement>) {
        if (event.button !== 0) return;
        const { clientX: x, clientY: y } = event;
        press.current = { x, y, nowX: x, nowY: y, dragging: false };
        event.currentTarget.setPointerCapture(event.pointerId);
      },
      onPointerMove(event: PointerEvent<HTMLElement>) {
        const hand = press.current;
        if (!hand) return;
        hand.nowX = event.clientX;
        hand.nowY = event.clientY;
        if (!hand.dragging && Math.hypot(hand.nowX - hand.x, hand.nowY - hand.y) > TAP_TOLERANCE) {
          hand.dragging = true;
          setGrip('pulling');
          start();
        }
      },
      onPointerUp() {
        if (press.current && !press.current.dragging) {
          press.current = null;
          go(3);
        } else letGo(true);
      },
      /** Die Seite scrollt, das war kein Ziehen. */
      onPointerCancel() {
        letGo(false);
      },
    }),
    [go, letGo, start],
  );

  return { view, grip, go, handle };
}
