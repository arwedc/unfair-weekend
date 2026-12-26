import 'server-only';
import { readStoreLink, type AppStores } from './stores';

/**
 * Links zur App aus `APP_STORE_URL` und `PLAY_STORE_URL`. `null`, solange beide fehlen: Dann bleibt
 * die Startseite auch nach dem Startdatum bei der Warteliste.
 */
export function appStores(): AppStores | null {
  const stores = {
    ios: readStoreLink(process.env.APP_STORE_URL),
    android: readStoreLink(process.env.PLAY_STORE_URL),
  };
  return stores.ios || stores.android ? stores : null;
}
