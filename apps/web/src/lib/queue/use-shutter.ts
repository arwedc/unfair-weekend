'use client';

import { useCallback, useEffect, useRef, useState, type PointerEvent } from 'react';
import { prefersReducedMotion } from './moves';

/** So lange bleibt der Rollladen offen, bevor er wieder herunterrasselt. */
const HOLD_MS = 2600;
/** Ab hier gilt er als ganz hochgezogen. */
const OPEN_ENOUGH = 0.92;
/** So viele Pixel darf ein Tippen verrutschen, ohne als Ziehen zu gelten. */
const TAP_TOLERANCE = 6;

/** Fällt, schlägt unten auf und federt zweimal nach. */
function bounce(t: number): number {
  if (t < 0.55) return (t / 0.55) ** 2;
  if (t < 0.82) return 1 - 0.11 * (1 - ((t - 0.685) / 0.135) ** 2);
  return 1 - 0.03 * (1 - ((t - 0.91) / 0.09) ** 2);
}

const easeOut = (t: number) => 1 - (1 - t) ** 3;

/**
 * Der Rollladen vor dem Laden. Man zieht ihn am Griff hoch, oder ein Klick macht es von allein.
 * Danach rasselt er zurück auf `rest`, die Stelle, an der er heute von allein steht.
 */
export function useShutter(rest: number) {
  const [pulled, setPulled] = useState<number | null>(null);
  const [used, setUsed] = useState(false);
  const frame = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const drag = useRef<{ y: number; open: number; height: number; moved: boolean } | null>(null);
  /** Nach dem Ziehen feuert der Browser noch einen Klick, der zählt nicht. */
  const skipClick = useRef(false);
  const current = useRef(rest);
  const open = pulled ?? rest;

  useEffect(() => {
    current.current = open;
  }, [open]);

  const stop = useCallback(() => {
    cancelAnimationFrame(frame.current);
    clearTimeout(timer.current);
  }, []);
  useEffect(() => stop, [stop]);

  const glide = useCallback(
    (to: number, duration: number, ease: (t: number) => number, done: () => void) => {
      stop();
      const from = current.current;
      if (prefersReducedMotion()) {
        setPulled(to);
        done();
        return;
      }
      const start = performance.now();
      const step = (time: number) => {
        const t = Math.min(1, Math.max(0, (time - start) / duration));
        setPulled(from + (to - from) * ease(t));
        if (t < 1) frame.current = requestAnimationFrame(step);
        else done();
      };
      frame.current = requestAnimationFrame(step);
    },
    [stop],
  );

  const drop = useCallback(() => {
    // Aus voller Höhe etwa eine Sekunde, von weiter unten entsprechend kürzer.
    const height = Math.max(0, current.current - rest);
    glide(rest, 380 + 620 * Math.sqrt(height), bounce, () => setPulled(null));
  }, [glide, rest]);

  const hold = useCallback(() => {
    clearTimeout(timer.current);
    timer.current = setTimeout(drop, HOLD_MS);
  }, [drop]);

  /** Zieht den Rollladen von allein hoch, hält kurz und lässt ihn fallen. */
  const peek = useCallback(() => {
    setUsed(true);
    glide(1, 620, easeOut, hold);
  }, [glide, hold]);

  const handle = {
    onPointerDown(event: PointerEvent<HTMLElement>) {
      if (event.button !== 0) return;
      const opening = event.currentTarget.closest('[data-opening]');
      if (!opening) return;
      stop();
      skipClick.current = false;
      event.currentTarget.setPointerCapture(event.pointerId);
      drag.current = {
        y: event.clientY,
        open: current.current,
        height: opening.clientHeight,
        moved: false,
      };
    },
    onPointerMove(event: PointerEvent<HTMLElement>) {
      const start = drag.current;
      if (!start) return;
      const distance = start.y - event.clientY;
      if (!start.moved && Math.abs(distance) < TAP_TOLERANCE) return;
      start.moved = true;
      setUsed(true);
      setPulled(Math.min(1, Math.max(0.02, start.open + distance / start.height)));
    },
    onPointerUp() {
      const start = drag.current;
      drag.current = null;
      if (!start?.moved) return;
      skipClick.current = true;
      if (current.current > OPEN_ENOUGH) glide(1, 120, easeOut, hold);
      else drop();
    },
    onPointerCancel() {
      if (!drag.current) return;
      drag.current = null;
      drop();
    },
    onClick() {
      if (skipClick.current) skipClick.current = false;
      else peek();
    },
  };

  return { open, moving: pulled !== null, wide: open > OPEN_ENOUGH, used, handle };
}
