/**
 * Bereiche, die nur angemeldet erreichbar sind.
 *
 * Next.js braucht in `proxy.ts` feste Texte im `matcher` und kann diese Liste dort nicht
 * einlesen. Ein Test (`protected-paths.test.ts`) prüft deshalb, dass jede Seite aus den
 * Ordnern (portal) und (admin) hier und im `matcher` steht. Fehlt eine, wird ihre Sitzung
 * nicht aufgefrischt und Partner fliegen nach einer Stunde raus.
 */
export const PROTECTED_PREFIXES = [
  '/angebote',
  '/einloesen',
  '/vorlagen',
  '/bewertungen',
  '/auszahlungen',
  '/profil',
  '/admin',
  '/zweiter-faktor',
  '/registrieren',
  '/antrag',
] as const;

/** Trifft den Bereich selbst und alles darunter, aber nicht `/profilbild` bei `/profil`. */
export function isProtectedPath(path: string): boolean {
  return PROTECTED_PREFIXES.some((prefix) => path === prefix || path.startsWith(`${prefix}/`));
}
