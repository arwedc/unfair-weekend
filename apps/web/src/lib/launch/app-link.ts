import type { AppStores, StoreName } from './stores';

/** Kennungen der App. Müssen zu `apps/mobile/app.json` passen, ein Test prüft das. */
export const APP_SCHEME = 'unfairweekend';
export const ANDROID_PACKAGE = 'de.unfairweekend.app';

/**
 * Link, der ein Angebot in der App öffnet. Auf Android führt derselbe Tipp ohne App gleich in den
 * Store. Das iPhone kann das nicht, dort bleibt man auf der Seite.
 */
export function appOfferLink(id: string, device: StoreName | null, stores: AppStores | null) {
  const path = `angebot/${id}`;
  if (device !== 'android') return `${APP_SCHEME}://${path}`;
  const store = stores?.android;
  const fallback = store ? `S.browser_fallback_url=${encodeURIComponent(store)};` : '';
  return `intent://${path}#Intent;scheme=${APP_SCHEME};package=${ANDROID_PACKAGE};${fallback}end`;
}

/** Nummer der App im App Store, steht im Link nach `/id`. Damit zeigt Safari oben „Öffnen“ an. */
export function appStoreId(link: string | null | undefined): string | null {
  return /\/id(\d{5,})(?:[/?#]|$)/.exec(link ?? '')?.[1] ?? null;
}
