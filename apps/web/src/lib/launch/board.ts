import type { OfferCategory, OfferType } from '@repo/shared';

/** Städte auf der Angebotstafel, mit ihrer Mitte wie in der App (`features/offers/cities.ts`). */
export const BOARD_CITIES = {
  muenster: { lat: 51.9607, lng: 7.6261 },
  koeln: { lat: 50.9384, lng: 6.9599 },
} as const;
export type BoardCity = keyof typeof BOARD_CITIES;

/** Was die Tafel aus `list_offers_v2` braucht. */
export interface OfferRow {
  id: string;
  title: string;
  category: OfferCategory;
  type: OfferType;
  starts_at: string;
  ends_at: string;
  free_seats: number;
  deal_price_cents: number;
  original_price_cents: number;
  discount_percent: number;
  company_name: string;
  lat: number | null;
  lng: number | null;
}

/** Eine Zeile der Tafel. */
export interface BoardOffer {
  id: string;
  title: string;
  category: OfferCategory;
  venue: string;
  /** Beginn eines Termins oder Ende eines Zeitraums, je nach `until`. */
  at: string;
  /** Lässt sich bis dahin einlösen, statt dann anzufangen. */
  until: boolean;
  freeSeats: number;
  dealPriceCents: number;
  originalPriceCents: number;
  discount: number;
}

export interface CityBoard {
  offers: readonly BoardOffer[];
  /** So viele gibt es dort außerdem. `null`, wenn es zu viele zum Zählen sind. */
  more: number | null;
}

export type Board = Record<BoardCity, CityBoard>;

/** So viele Zeilen hat die Tafel je Stadt. */
const ROWS = 5;
/** Was weiter weg ist, zählt zu keiner der beiden Städte. */
const RADIUS_KM = 60;

/** Entfernung in Kilometern. Auf so kurzen Strecken genügt die Ebene. */
function distance(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const north = (a.lat - b.lat) * 111.2;
  const east = (a.lng - b.lng) * 111.2 * Math.cos((((a.lat + b.lat) / 2) * Math.PI) / 180);
  return Math.hypot(north, east);
}

function cityOf({ lat, lng }: OfferRow): BoardCity | null {
  if (lat === null || lng === null) return null;
  const [nearest] = (Object.keys(BOARD_CITIES) as BoardCity[])
    .map((city) => ({ city, away: distance({ lat, lng }, BOARD_CITIES[city]) }))
    .sort((a, b) => a.away - b.away);
  return nearest && nearest.away <= RADIUS_KM ? nearest.city : null;
}

/**
 * Füllt die Tafel mit den nächsten freien Angeboten je Stadt. `rows` kommt nach Zeit sortiert aus
 * der Datenbank. Findet ein Kurs öfter statt, steht er nur einmal da. `complete` heißt, dass in
 * `rows` alle Angebote stecken und sich die übrigen zählen lassen.
 */
export function buildBoard(rows: readonly OfferRow[], complete: boolean): Board {
  const board = (city: BoardCity): CityBoard => {
    const local = rows.filter((row) => cityOf(row) === city);
    const seen = new Set<string>();
    const offers: BoardOffer[] = [];
    for (const row of local) {
      const name = `${row.company_name}\n${row.title}`;
      if (offers.length === ROWS || seen.has(name)) continue;
      seen.add(name);
      const until = row.type === 'zeitraum';
      offers.push({
        id: row.id,
        title: row.title,
        category: row.category,
        venue: row.company_name,
        at: until ? row.ends_at : row.starts_at,
        until,
        freeSeats: row.free_seats,
        dealPriceCents: row.deal_price_cents,
        originalPriceCents: row.original_price_cents,
        discount: row.discount_percent,
      });
    }
    return { offers, more: complete ? local.length - offers.length : null };
  };
  return { muenster: board('muenster'), koeln: board('koeln') };
}
