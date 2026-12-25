/** Name des Query-Parameters für den Rücksprung nach dem Login. */
export const NEXT_PARAM = 'weiter';

/** Nur zum Prüfen relativer Pfade. Die Adresse gibt es nicht und sie wird nie aufgerufen. */
const CHECK_ORIGIN = 'https://intern.invalid';

/**
 * Steuerzeichen, Leerzeichen und Backslash. Browser entfernen Tab und Zeilenumbruch beim Lesen
 * einer Adresse und lesen `\` als `/`: Aus `/<Tab>/boese.de` würde sonst `//boese.de`.
 */
function hasUnsafeCharacter(value: string): boolean {
  for (const char of value) {
    const code = char.charCodeAt(0);
    if (code <= 0x20 || code === 0x7f || char === '\\') return true;
  }
  return false;
}

/**
 * Ziel nach dem Login, nur innerhalb der Website. Nimmt ausschließlich Pfade wie
 * `/einloesen/abc`, damit niemand über einen präparierten Link auf fremde Seiten umleitet.
 */
export function safeNext(value: unknown): string | null {
  if (typeof value !== 'string' || value.length === 0 || value.length > 300) return null;
  if (hasUnsafeCharacter(value)) return null;
  if (!value.startsWith('/') || value.startsWith('//')) return null;

  let url: URL;
  try {
    url = new URL(value, CHECK_ORIGIN);
  } catch {
    return null;
  }
  // So lesen, wie es der Browser tut: `/a/..//boese.de` wird zu `//boese.de`.
  if (url.origin !== CHECK_ORIGIN || url.pathname.startsWith('//')) return null;
  if (url.pathname.startsWith('/login')) return null;
  return value;
}

/** `/login` mit Rücksprungziel (falls gültig) und optionalem Grund. */
export function loginUrl(next?: string | null, reason?: string): string {
  const params = new URLSearchParams();
  if (reason) params.set('grund', reason);
  const target = safeNext(next);
  if (target) params.set(NEXT_PARAM, target);
  const query = params.toString();
  return query ? `/login?${query}` : '/login';
}
