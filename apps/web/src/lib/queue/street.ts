import type { Place, Waiter, Waitlist } from '@/lib/waitlist/types';

/** Was in der Schlange nebeneinander steht, vom Laden aus gezählt. `at` und `size` in Schritten. */
export type StreetItem =
  | { kind: 'person'; at: number; size: 1; waiter: Waiter; own: boolean }
  /** Bei langer Schlange fehlt die Mitte: ein Schild sagt, wie viele dort noch stehen. */
  | { kind: 'gap'; at: number; size: number; count: number };

export interface Street {
  items: readonly StreetItem[];
  /** Schritte bis zum freien Platz am Ende. */
  length: number;
  /** Wo man selbst steht, `null` ohne eigenen Platz. */
  own: number | null;
  /** Leute insgesamt, auch die nicht gezeigten. */
  people: number;
}

/** Breite des Schilds in Schritten. */
export const GAP_SIZE = 5;

/**
 * Eigenen Platz in den Stand der Warteliste einsetzen. Der Stand kommt aus einem Zwischenspeicher
 * und kennt einen eben gezogenen Platz noch nicht. Wer sich gerade umgezogen hat, sieht das sofort.
 */
export function withOwnPlace(waitlist: Waitlist, place: Place | null): Waitlist {
  if (!place) return waitlist;
  const own: Waiter = {
    number: place.number,
    figure: place.figure,
    category: place.categories[0] ?? null,
    invited: place.invited,
  };
  const { status, figures } = waitlist;
  if (figures.some((waiter) => waiter.number === place.number)) {
    return {
      status,
      figures: figures.map((waiter) => (waiter.number === place.number ? own : waiter)),
    };
  }
  const next = [...figures, own].sort((a, b) => a.number - b.number);
  // Schon gezählt: Der Platz liegt nur in der Mitte, die nicht mitkommt.
  if (place.number < status.nextNumber) return { status, figures: next };
  return {
    status: {
      ...status,
      people: status.people + 1,
      muenster: status.muenster + (place.city === 'muenster' ? 1 : 0),
      koeln: status.koeln + (place.city === 'koeln' ? 1 : 0),
      nextNumber: place.number + 1,
    },
    figures: next,
  };
}

/**
 * Stellt die Leute auf. Fehlen welche, kommen Schilder an die Lücke: hinter die ersten `front`
 * Leute und, wenn der eigene Platz in der Mitte liegt, vor und hinter ihn.
 */
export function buildStreet(waitlist: Waitlist, place: Place | null, front = 120): Street {
  const { figures, status } = waitlist;
  const missing = Math.max(0, status.people - figures.length);
  const items: StreetItem[] = [];
  let at = 0;
  let ownAt: number | null = null;
  const gap = (count: number) => {
    if (count <= 0) return;
    items.push({ kind: 'gap', at, size: GAP_SIZE, count });
    at += GAP_SIZE;
  };

  const ownIndex = place ? figures.findIndex((waiter) => waiter.number === place.number) : -1;
  // Genau hinter dem Anfang und nicht am Ende: Der eigene Platz steht allein in der Lücke.
  const ownInGap =
    missing > 0 && place !== null && ownIndex === front && ownIndex < figures.length - 1;
  const before = ownInGap ? Math.min(missing, Math.max(0, place.ahead - front)) : missing;

  figures.forEach((waiter, index) => {
    if (index === front) gap(before);
    const own = waiter.number === place?.number;
    if (own) ownAt = at;
    items.push({ kind: 'person', at, size: 1, waiter, own });
    at += 1;
    if (ownInGap && index === front) gap(missing - before);
  });
  if (figures.length <= front) gap(missing);

  return { items, length: at, own: ownAt, people: status.people };
}

/** Der Ausschnitt der Schlange zwischen zwei Stellen (in Schritten), mit etwas Rand. */
export function visibleItems(street: Street, from: number, to: number): readonly StreetItem[] {
  return street.items.filter((item) => item.at + item.size >= from && item.at <= to);
}

/** So viele Leute stehen ab dieser Stelle noch weiter hinten, auch die auf Schildern. */
export function peopleBeyond(street: Street, at: number): number {
  return street.items.reduce((sum, item) => {
    if (item.at < at) return sum;
    return sum + (item.kind === 'gap' ? item.count : 1);
  }, 0);
}
