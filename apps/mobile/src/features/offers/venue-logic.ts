/** Reine Logik für die Standortseite. */

/** So viel, wie die Seite von einer Abfrage (TanStack Query) wissen muss. */
export interface LoadState {
  data?: unknown;
  error: unknown;
  isPending: boolean;
}

/**
 * Die Abfragen der Seite. Läuft eine mangels ID gar nicht, hier `null` übergeben: Sie bleibt sonst
 * für immer „pending“, und die Seite lädt ohne Netz oder bei einem gelöschten Angebot endlos.
 */
export interface VenueQueries {
  /** Angebot aus dem Link, über das wir zum Standort kommen. */
  entry: LoadState | null;
  place: LoadState | null;
  /** Alle Angebote am Standort. */
  offers: LoadState | null;
  /** Das gerade gewählte Angebot. */
  selected: LoadState | null;
}

/**
 * Was die ganze Seite zeigt. Sobald der Name bekannt ist, bleibt die Seite stehen, auch wenn eine
 * andere Abfrage (oder das Nachladen im Hintergrund) fehlschlägt.
 */
export function venuePageState(
  { entry, place, offers, selected }: VenueQueries,
  hasName: boolean,
): 'loading' | 'ready' | 'error' | 'notFound' {
  if (entry?.isPending || place?.isPending) return 'loading';
  if (hasName) return 'ready';
  if (offers?.isPending || selected?.isPending) return 'loading';
  return (entry?.error ?? place?.error ?? offers?.error ?? selected?.error) ? 'error' : 'notFound';
}

/** Was auf der fertigen Seite im Bereich des Angebots steht. „none“ = hier gibt es gerade keins. */
export function venueOfferState({
  offers,
  selected,
}: Pick<VenueQueries, 'offers' | 'selected'>): 'offer' | 'loading' | 'error' | 'none' {
  if (selected?.data) return 'offer';
  const source = selected ?? offers;
  if (source?.isPending) return 'loading';
  return source?.error ? 'error' : 'none';
}

/** Klein, ohne Akzente, Leerzeichen und Satzzeichen: „Theatre, Music“ → „theatremusic“. */
function normalizeName(value: string): string {
  return value
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]/gu, '');
}

/**
 * Standortname als Untertitel unter dem Firmennamen, aber nur, wenn er etwas Neues sagt.
 * Leer, gleich oder schon im Firmennamen enthalten (z. B. „Museum X“ unter „Lithuanian Museum X“) → null.
 * Ergänzt er den Firmennamen („Café Ü – Hafen“ unter „Café Ü“), bleibt er stehen.
 */
export function distinctSubtitle(companyName: string, locationName: string): string | null {
  const subtitle = locationName.trim();
  const location = normalizeName(subtitle);
  if (!location || normalizeName(companyName).includes(location)) return null;
  return subtitle;
}
