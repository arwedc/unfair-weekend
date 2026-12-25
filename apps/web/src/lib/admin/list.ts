/** Suchparameter einer Seite, so wie Next.js sie liefert. */
export type SearchParams = Record<string, string | string[] | undefined>;

/** Namen der Suchparameter auf den Admin-Seiten (deutsch, wie die Pfade). */
export const PARAM = {
  view: 'ansicht',
  search: 'suche',
  partner: 'partner',
  blocked: 'gesperrt',
  weeks: 'wochen',
  page: 'seite',
} as const;

/** Zeilen je Seite. */
export const PAGE_SIZE = 25;

/** Längste sinnvolle Suche. Alles darüber ist ein Versehen, z. B. ein eingefügter Text. */
const MAX_LENGTH = 100;

/** Wert eines Suchparameters ohne Leerzeichen am Rand, sonst leer. */
export function readParam(params: SearchParams, name: string): string {
  const value = params[name];
  return ((Array.isArray(value) ? value[0] : value) ?? '').trim().slice(0, MAX_LENGTH);
}

/** Liest eine von mehreren festen Möglichkeiten. Alles Unbekannte wird zur ersten. */
export function readOption<T extends string>(
  params: SearchParams,
  name: string,
  options: readonly [T, ...T[]],
): T {
  const value = readParam(params, name);
  return options.find((option) => option === value) ?? options[0];
}

/** Seitenzahl ab 1. */
export function readPage(params: SearchParams): number {
  const page = Number(readParam(params, PARAM.page));
  return Number.isInteger(page) && page >= 1 && page <= 10_000 ? page : 1;
}

/** Adresse mit Filtern. Leere Werte und die erste Seite fallen weg, das hält Links kurz. */
export function listHref(
  path: string,
  filters: Record<string, string | number | null | undefined>,
): string {
  const query = new URLSearchParams();
  for (const [name, value] of Object.entries(filters)) {
    if (value === null || value === undefined || value === '') continue;
    if (name === PARAM.page && Number(value) <= 1) continue;
    query.set(name, String(value));
  }
  const text = query.toString();
  return text ? `${path}?${text}` : path;
}

/** Anzahl der Seiten, mindestens eine. */
export function pageCount(total: number): number {
  return Math.max(1, Math.ceil(total / PAGE_SIZE));
}

/** Für `ilike`: `%`, `_` und `\` sind dort Platzhalter und sollen als Zeichen zählen. */
export function likePattern(search: string): string {
  return `%${search.replace(/[\\%_]/g, '\\$&')}%`;
}
