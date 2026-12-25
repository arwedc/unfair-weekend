const ADMIN_HOME = '/admin';
const PORTAL_HOME = '/angebote';

/** Antwort von `get_my_account()`, soweit sie fürs Routing gebraucht wird. */
export interface AccountRouting {
  role?: string;
  location?: { status?: string } | null;
}

/**
 * Startseite je nach Konto. Admins in den Admin-Bereich; Standorte je nach Stand der
 * Registrierung (Unternehmen fehlt → `/registrieren`, noch nicht freigeschaltet → `/antrag`).
 * `null` heißt: Das Konto gehört nicht auf die Website (z. B. ein Nutzerkonto der App).
 */
export function accountHome(account: AccountRouting | null | undefined): string | null {
  if (account?.role === 'admin') return ADMIN_HOME;
  if (account?.role !== 'standort') return null;
  if (!account.location) return '/registrieren';
  return account.location.status === 'approved' ? PORTAL_HOME : '/antrag';
}

/**
 * Ziel nach dem Login: zurück auf die gewünschte Seite (z. B. ein gescannter QR-Link), wenn das
 * Konto sie öffnen darf, sonst seine Startseite. `next` ist schon mit `safeNext` geprüft.
 */
export function loginDestination(
  account: AccountRouting | null | undefined,
  next: string | null,
): string | null {
  const home = accountHome(account);
  if (!next) return home;
  const isAdminPage = /^\/admin(?![^/?#])/.test(next);
  if (home === ADMIN_HOME) return isAdminPage ? next : home;
  return home === PORTAL_HOME && !isAdminPage ? next : home;
}
