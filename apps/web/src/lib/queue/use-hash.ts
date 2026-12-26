'use client';

import { useCallback, useSyncExternalStore } from 'react';

const listeners = new Set<() => void>();

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  window.addEventListener('hashchange', listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('hashchange', listener);
  };
}

/** Setzt den Anker in der Adresse, ohne zu scrollen und ohne Eintrag im Verlauf. `''` nimmt ihn heraus. */
export function replaceHash(hash: string): void {
  window.history.replaceState(null, '', window.location.pathname + window.location.search + hash);
  // `replaceState` meldet sich nicht von selbst.
  for (const listener of listeners) listener();
}

/**
 * Steht `hash` (mit `#`) gerade in der Adresse? So öffnen normale Links einen Bereich, auch bevor
 * die Skripte da sind, und die Zurück-Taste schließt ihn wieder. `clear` nimmt den Anker heraus.
 */
export function useHash(hash: string): readonly [active: boolean, clear: () => void] {
  const active = useSyncExternalStore(
    subscribe,
    () => window.location.hash === hash,
    () => false,
  );
  const clear = useCallback(() => {
    if (window.location.hash === hash) replaceHash('');
  }, [hash]);
  return [active, clear];
}
