import { getBoard } from '@/lib/launch/offers';
import type { AppStores } from '@/lib/launch/stores';
import { OfferBoard } from './offer-board';

/** Echte Angebote aus der Datenbank. Ohne Angebote fehlt der ganze Abschnitt. */
export async function Offers({ stores, now }: { stores: AppStores; now: number }) {
  const found = await getBoard();
  if (!found || Object.values(found.board).every(({ offers }) => offers.length === 0)) return null;
  return <OfferBoard {...found} stores={stores} now={now} />;
}
