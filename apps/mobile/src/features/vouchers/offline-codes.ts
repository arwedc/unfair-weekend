/**
 * Hält die aktiven Codes verschlüsselt auf dem Gerät, damit man sie vor Ort auch ohne Netz
 * zeigen kann. Der Server bleibt die Wahrheit: Eingelöst wird immer online beim Anbieter.
 */
import { secureStorage } from '@/lib/secure-session-storage';

import { packOfflineCodes, unpackOfflineCodes, type OfflineCodes } from './offline-logic';
import type { Voucher } from './voucher-logic';

/** Ein Platz für alle Konten: Es liegen nie Codes von zwei Personen auf dem Gerät. */
const STORAGE_KEY = 'unfair-weekend.codes';

/** Nacheinander arbeiten, damit beim Abmelden kein angefangenes Speichern hinterherkommt. */
let queue: Promise<unknown> = Promise.resolve();

function inOrder<T>(task: () => Promise<T>): Promise<T> {
  const result = queue.then(task);
  queue = result.catch(() => undefined);
  return result;
}

export function saveOfflineCodes(
  userId: string,
  vouchers: readonly Voucher[],
  savedAt: number,
): Promise<void> {
  return inOrder(async () => {
    const packed = packOfflineCodes(userId, vouchers, savedAt);
    if (packed === null) await secureStorage.removeItem(STORAGE_KEY);
    else await secureStorage.setItem(STORAGE_KEY, packed);
  });
}

export function loadOfflineCodes(userId: string): Promise<OfflineCodes | null> {
  return inOrder(async () => {
    try {
      return unpackOfflineCodes(await secureStorage.getItem(STORAGE_KEY), userId);
    } catch {
      // Beschädigt oder Schlüsselbund gesperrt: wie „nichts gespeichert“.
      return null;
    }
  });
}

/** Beim Abmelden und nach dem Löschen des Kontos. Wirft nie. */
export function clearOfflineCodes(): Promise<void> {
  return inOrder(() => secureStorage.removeItem(STORAGE_KEY)).catch(() => undefined);
}
