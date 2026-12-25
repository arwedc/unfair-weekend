/**
 * Codes für den Fall ohne Netz: was auf dem Gerät gespeichert wird und was davon beim Lesen
 * noch gilt. Reine Logik mit Tests, das Speichern selbst steht in `offline-codes.ts`.
 */
import { toDate, type DateInput } from '@repo/shared';

import { isActive, type Voucher } from './voucher-logic';

/** Hochzählen, wenn sich der Aufbau ändert. Ältere Stände werden dann verworfen. */
const FORMAT_VERSION = 1;

export interface OfflineCodes {
  /** Wann der Server die Codes zuletzt bestätigt hat (Millisekunden). */
  savedAt: number;
  vouchers: Voucher[];
}

/**
 * Text zum Speichern oder null, wenn es nichts zu speichern gibt. Nur aktive Codes: Mehr braucht
 * vor Ort niemand, und je weniger Daten auf dem Gerät liegen, desto besser.
 */
export function packOfflineCodes(
  userId: string,
  vouchers: readonly Voucher[],
  savedAt: number,
): string | null {
  const active = vouchers.filter((voucher) => isActive(voucher));
  if (active.length === 0) return null;
  return JSON.stringify({ version: FORMAT_VERSION, userId, savedAt, vouchers: active });
}

function isUsable(value: unknown): value is Voucher {
  if (typeof value !== 'object' || value === null) return false;
  const voucher = value as Partial<Voucher>;
  return (
    typeof voucher.id === 'string' &&
    typeof voucher.token === 'string' &&
    typeof voucher.short_code === 'string' &&
    typeof voucher.starts_at === 'string' &&
    typeof voucher.ends_at === 'string' &&
    voucher.status === 'aktiv'
  );
}

/**
 * Liest gespeicherte Codes. Liefert null, wenn sie einem anderen Konto gehören, beschädigt sind
 * oder kein Code mehr gilt. Codes gelten bis zum Ende des Angebots, danach nimmt sie der Server
 * nicht mehr an.
 */
export function unpackOfflineCodes(
  raw: string | null,
  userId: string,
  now: DateInput = new Date(),
): OfflineCodes | null {
  if (!raw) return null;
  let stored: Record<string, unknown>;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null) return null;
    stored = parsed as Record<string, unknown>;
  } catch {
    return null;
  }
  if (stored.version !== FORMAT_VERSION || stored.userId !== userId) return null;
  if (typeof stored.savedAt !== 'number' || !Array.isArray(stored.vouchers)) return null;

  const current = toDate(now).getTime();
  const vouchers = stored.vouchers.filter(
    (voucher): voucher is Voucher =>
      isUsable(voucher) && new Date(voucher.ends_at).getTime() > current,
  );
  return vouchers.length > 0 ? { savedAt: stored.savedAt, vouchers } : null;
}
