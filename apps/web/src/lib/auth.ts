import 'server-only';
import { redirect } from 'next/navigation';
import { cache } from 'react';
import { parseRpcError, type Enums } from '@repo/shared';
import { SECOND_FACTOR_HREF } from '@/lib/account/second-factor';
import { loginUrl } from '@/lib/safe-redirect';
import { createClient } from '@/lib/supabase/server';

/** Standort aus `get_my_account().location` (siehe docs/BACKEND.md). */
export interface PortalLocation {
  id: string;
  name: string;
  status: Enums<'location_status'>;
  status_reason: string | null;
  company_id: string;
  company_name: string;
}

export interface PortalAccount {
  userId: string;
  location: PortalLocation;
}

export interface MyAccountJson {
  user_id: string;
  role: Enums<'app_role'>;
  location: PortalLocation | null;
}

/** Kein passendes Konto oder Token abgelehnt (PGRST30x): wie abgemeldet behandeln. */
function meansSignedOut(error: { code?: string; message: string }): boolean {
  return parseRpcError(error)?.code !== 'UNBEKANNT' || Boolean(error.code?.startsWith('PGRST30'));
}

/**
 * Angemeldetes Konto mit Rolle und (falls vorhanden) Standort, sonst `null`.
 * Ist die Datenbank nicht erreichbar, wirft die Funktion. Dann erscheint die Fehlerseite mit
 * „Erneut versuchen“ und nicht fälschlich „Dieses Konto gehört zu keinem Standort“.
 * Menü und Seite fragen beide danach, `cache` macht daraus eine Abfrage je Seitenaufruf.
 */
export const getMyAccount = cache(async (): Promise<MyAccountJson | null> => {
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  if (!claims?.claims) return null;

  const { data, error } = await supabase.rpc('get_my_account');
  if (error) {
    if (meansSignedOut(error)) return null;
    throw new Error(`Konto konnte nicht geladen werden: ${error.message}`, { cause: error });
  }
  return data ? (data as unknown as MyAccountJson) : null;
});

/** E-Mail-Adresse, mit der dieser Browser angemeldet ist. */
export async function getMyEmail(): Promise<string | null> {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  return data?.claims.email ?? null;
}

/**
 * Angemeldeter Standort-Account oder `null`.
 * Nutzer- und Admin-Konten ohne Standort zählen hier nicht als angemeldet.
 */
export async function getAccount(): Promise<PortalAccount | null> {
  const account = await getMyAccount();
  if (!account?.location) return null;
  return { userId: account.user_id, location: account.location };
}

/**
 * Für Seiten im Portal: ohne Standort-Account zurück zum Login.
 * `next` ist die Seite, auf die es nach dem Login zurückgeht (z. B. ein gescannter QR-Link).
 * Standorte, die noch nicht freigeschaltet sind, sehen statt des Portals ihren Antragsstatus.
 */
export async function requireAccount(next?: string): Promise<PortalAccount> {
  const account = await getAccount();
  if (!account) redirect(loginUrl(next, 'kein-standort'));
  if (account.location.status !== 'approved') redirect('/antrag');
  return account;
}

export interface AdminAccess {
  /** `offen`: darf rein. `code`: zweiten Faktor eingeben. `einrichten`: Pflicht, aber noch keiner da. */
  access: 'offen' | 'code' | 'einrichten';
  /** Ist der zweite Faktor für alle Admins Pflicht? */
  required: boolean;
}

/** Zugang eines Admin-Kontos, `null` bei allen anderen. Rolle und Regel kommen frisch aus der DB. */
export const getAdminAccess = cache(async (): Promise<AdminAccess | null> => {
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  if (!claims?.claims) return null;

  const { data, error } = await supabase.rpc('get_admin_access').single();
  if (error) {
    if (meansSignedOut(error)) return null;
    throw new Error(`Zugang konnte nicht geprüft werden: ${error.message}`, { cause: error });
  }
  return { access: data.access as AdminAccess['access'], required: data.mfa_required };
});

/** Für Admin-Seiten und -Actions. Die eigentliche Prüfung macht die Datenbank bei jeder Funktion. */
export async function requireAdmin(): Promise<void> {
  const admin = await getAdminAccess();
  if (!admin) redirect(loginUrl(null, 'kein-admin'));
  if (admin.access !== 'offen') redirect(SECOND_FACTOR_HREF);
}
