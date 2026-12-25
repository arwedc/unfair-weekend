'use client';

import { useEffect, useRef, useState } from 'react';

/**
 * Uhrzeit des Servers, die im Browser weiterläuft (alle 30 Sekunden). So erscheinen Knöpfe auch
 * dann rechtzeitig, wenn die Seite seit einer Stunde offen ist oder die Uhr am Gerät falsch geht.
 * `serverNow` ist die Zeit beim Aufbau der Seite, spätere Werte zählen nicht mehr.
 */
export function useServerClock(serverNow: number): number {
  const offset = useRef<number | null>(null);
  const [now, setNow] = useState(serverNow);

  useEffect(() => {
    offset.current ??= serverNow - Date.now();
    const tick = () => setNow(Date.now() + (offset.current ?? 0));
    const id = setInterval(tick, 30_000);
    return () => clearInterval(id);
  }, [serverNow]);

  return now;
}
