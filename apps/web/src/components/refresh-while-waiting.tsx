'use client';

import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

const PAUSE_MS = 10_000;
/** Danach hängt etwas, und Nachfragen hilft nicht mehr. */
const MAX_ROUNDS = 12;

/** Lädt die Daten der Seite zwei Minuten lang immer wieder neu, solange sie auf etwas wartet. */
export function RefreshWhileWaiting() {
  const router = useRouter();
  useEffect(() => {
    let round = 0;
    const id = setInterval(() => {
      round += 1;
      if (round >= MAX_ROUNDS) clearInterval(id);
      if (document.visibilityState === 'visible') router.refresh();
    }, PAUSE_MS);
    return () => clearInterval(id);
  }, [router]);
  return null;
}
