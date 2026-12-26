'use client';

import { useEffect, useState } from 'react';

/** Geht die Uhr am Gerät weiter daneben als das, gilt die des Servers. */
const TOLERANCE_MS = 2 * 60_000;

/**
 * Uhrzeit im Sekundentakt für den Countdown. Der erste Wert ist `serverNow`, damit Server und
 * Browser dasselbe zeichnen. Danach zählt die Uhr des Geräts, außer sie ist verstellt.
 */
export function useClock(serverNow: number): number {
  const [now, setNow] = useState(serverNow);

  useEffect(() => {
    const drift = serverNow - Date.now();
    const offset = Math.abs(drift) > TOLERANCE_MS ? drift : 0;
    let timer: ReturnType<typeof setTimeout>;
    const tick = () => {
      const current = Date.now() + offset;
      setNow(current);
      // Immer kurz nach dem Sekundenwechsel, sonst springt die Anzeige manchmal um zwei.
      timer = setTimeout(tick, 1005 - (current % 1000));
    };
    tick();
    return () => clearTimeout(timer);
  }, [serverNow]);

  return now;
}
