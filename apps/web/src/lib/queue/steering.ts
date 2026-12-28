/** Pfeiltasten und WASD, nach der Lage auf der Tastatur. */
const KEYS: Record<string, readonly [x: number, y: number]> = {
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  KeyW: [0, -1],
  KeyS: [0, 1],
  KeyA: [-1, 0],
  KeyD: [1, 0],
};

/** Ab so vielen Pixeln gilt ein Wischen als Richtung. */
const SWIPE = 9;
/** Weiter weg zieht der Finger den Anfang mit. So zählt immer nur, wohin er sich zuletzt bewegt. */
const LEASH = 30;

const isTyping = (target: EventTarget | null) =>
  target instanceof Element && target.closest('input, textarea, select') !== null;

/**
 * Lenken mit allem, was gerade da ist. Die Maus zeigt auf eine Stelle, der Finger wischt in eine
 * Richtung (irgendwo auf `surface`, damit er das Spiel nicht verdeckt), Tasten gehen auch. Die
 * Rückgabe hört wieder auf zuzuhören.
 */
export function steer(
  surface: Element,
  on: {
    /** Stelle im Fenster des Browsers. */
    point: (x: number, y: number) => void;
    /** Richtung in Radiant, 0 ist rechts, im Uhrzeigersinn. */
    heading: (angle: number) => void;
    stop: () => void;
  },
): () => void {
  const pressed = new Set<string>();
  const byKeys = () => {
    let [x, y] = [0, 0];
    for (const key of pressed) {
      x += KEYS[key]?.[0] ?? 0;
      y += KEYS[key]?.[1] ?? 0;
    }
    if (x || y) on.heading(Math.atan2(y, x));
  };
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'Escape') {
      on.stop();
      return;
    }
    if (!KEYS[event.code] || event.metaKey || event.ctrlKey || event.altKey) return;
    if (isTyping(event.target)) return;
    // Sonst scrollt die Seite.
    event.preventDefault();
    if (event.repeat) return;
    pressed.add(event.code);
    byKeys();
  };
  const onKeyUp = (event: KeyboardEvent) => {
    if (pressed.delete(event.code)) byKeys();
  };

  let finger: { id: number; x: number; y: number } | null = null;
  const onPointerDown = (event: PointerEvent) => {
    if (event.pointerType === 'mouse') return;
    if (!(event.target instanceof Element) || !surface.contains(event.target)) return;
    finger = { id: event.pointerId, x: event.clientX, y: event.clientY };
  };
  const onPointerMove = (event: PointerEvent) => {
    if (event.pointerType === 'mouse') {
      on.point(event.clientX, event.clientY);
      return;
    }
    if (finger?.id !== event.pointerId) return;
    const [x, y] = [event.clientX - finger.x, event.clientY - finger.y];
    const way = Math.hypot(x, y);
    if (way < SWIPE) return;
    on.heading(Math.atan2(y, x));
    if (way <= LEASH) return;
    finger.x += x * (1 - LEASH / way);
    finger.y += y * (1 - LEASH / way);
  };
  const onPointerEnd = (event: PointerEvent) => {
    if (finger?.id === event.pointerId) finger = null;
  };

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerup', onPointerEnd);
  window.addEventListener('pointercancel', onPointerEnd);
  return () => {
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('keyup', onKeyUp);
    window.removeEventListener('pointerdown', onPointerDown);
    window.removeEventListener('pointermove', onPointerMove);
    window.removeEventListener('pointerup', onPointerEnd);
    window.removeEventListener('pointercancel', onPointerEnd);
  };
}
