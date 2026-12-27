import type { Waitlist } from '@/lib/waitlist/types';

/** Links zur App in den Stores, `null`, wo es sie (noch) nicht gibt. */
export interface AppStores {
  ios: string | null;
  android: string | null;
}

export type StoreName = keyof AppStores;

/** Liest einen Link aus den Einstellungen. Alles außer `https` gilt als nicht eingetragen. */
export function readStoreLink(value: string | undefined): string | null {
  const link = value?.trim() ?? '';
  return URL.canParse(link) && new URL(link).protocol === 'https:' ? link : null;
}

/** Zu welchem Store dieses Gerät gehört, `null` am Computer. */
export function storeFor(userAgent: string, touchPoints = 0): StoreName | null {
  if (/iPhone|iPad|iPod/.test(userAgent)) return 'ios';
  if (/Android/.test(userAgent)) return 'android';
  // iPads geben sich als Mac aus, nur haben Macs keinen Touchscreen.
  return /Macintosh/.test(userAgent) && touchPoints > 1 ? 'ios' : null;
}

/**
 * Hat der Laden auf? Ab dem Startdatum, aber erst, wenn es die App irgendwo gibt. Antwortet die
 * Datenbank nicht (`null`), zählen die Links: Nach dem Start soll niemand wieder vor einer
 * geschlossenen Tür stehen.
 */
export function isOpen(waitlist: Waitlist | null, now: number, stores: AppStores | null): boolean {
  if (!stores) return false;
  if (!waitlist) return true;
  const { launchAt } = waitlist.status;
  return launchAt !== null && Date.parse(launchAt) <= now;
}
