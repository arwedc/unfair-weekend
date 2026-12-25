'use client';

import { useCallback, useRef, useState } from 'react';

/**
 * Rückfrage in zwei Schritten: Ein Knopf öffnet sie, „Abbrechen“ holt ihn zurück. Der Fokus geht
 * mit, sonst fiele er an den Seitenanfang, sobald der Knopf verschwindet.
 *
 * `focusRef` gehört an den Knopf und an die Rückfrage (dort zusammen mit `tabIndex={-1}`).
 */
export function useConfirm() {
  const [open, setOpen] = useState(false);
  const used = useRef(false);
  const focusRef = useCallback((element: HTMLElement | null) => {
    if (used.current) element?.focus();
  }, []);
  const set = (next: boolean) => {
    used.current = true;
    setOpen(next);
  };
  return { open, focusRef, ask: () => set(true), dismiss: () => set(false) };
}
