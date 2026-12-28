/**
 * Updates ohne Store. Beim Start holt expo-updates ein neues Update von selbst und zeigt es beim
 * nächsten Start. Viele beenden Apps aber nie, deshalb schaut die App auch beim Zurückkommen nach
 * und erneuert sich, wenn sie länger im Hintergrund war. Niemand muss dafür etwas antippen.
 *
 * In Expo Go, in Entwicklungs-Builds und ohne EAS-Projekt passiert nichts (`Updates.isEnabled`).
 */
import { usePathname } from 'expo-router';
import * as Updates from 'expo-updates';
import { useEffect, useRef } from 'react';
import { AppState } from 'react-native';

import { onReturn } from './version-logic';

/** Holt ein Update, falls es eins gibt. Liefert true, wenn es fertig auf dem Gerät liegt. */
async function download(): Promise<boolean> {
  try {
    if (!(await Updates.checkForUpdateAsync()).isAvailable) return false;
    const result = await Updates.fetchUpdateAsync();
    return result.isNew || result.isRollBackToEmbedded;
  } catch {
    // Kein Netz oder Server nicht erreichbar: beim nächsten Mal
    return false;
  }
}

export function useQuietUpdates(): void {
  const pathname = usePathname();
  const pathRef = useRef(pathname);
  useEffect(() => {
    pathRef.current = pathname;
  }, [pathname]);

  useEffect(() => {
    if (__DEV__ || !Updates.isEnabled) return;
    let ready = false;
    let leftAt: number | null = null;
    // Den Start übernimmt expo-updates selbst
    let checkedAt = Date.now();

    const subscription = AppState.addEventListener('change', (next) => {
      const now = Date.now();
      if (next === 'background') leftAt = now;
      if (next !== 'active' || leftAt === null) return;
      const step = onReturn({
        ready,
        awayMs: now - leftAt,
        sinceCheckMs: now - checkedAt,
        pathname: pathRef.current,
      });
      leftAt = null;
      if (step === 'apply') {
        void Updates.reloadAsync().catch(() => undefined);
      } else if (step === 'check') {
        checkedAt = now;
        void download().then((done) => {
          ready = done;
        });
      }
    });
    return () => subscription.remove();
  }, []);
}
