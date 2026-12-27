import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';
import type { Database } from '@repo/shared';
import { loginDestination, type AccountRouting } from '@/lib/account-home';
import { isProtectedPath } from '@/lib/protected-paths';
import { loginUrl, NEXT_PARAM, safeNext } from '@/lib/safe-redirect';
import { assertSupabaseEnv, SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from '@/lib/supabase/env';

/**
 * Frischt bei jeder Anfrage die Supabase-Session auf (Token-Refresh über Cookies)
 * und schickt Nicht-Angemeldete aus dem Portal zum Login. Angemeldete landen von der
 * Seite für Unternehmen und vom Login direkt in ihrem Bereich.
 * Die eigentliche Rechteprüfung machen die RPCs in der Datenbank.
 */
export async function proxy(request: NextRequest) {
  // Klare Meldung statt der englischen Supabase-Fehlermeldung, wenn .env.local fehlt.
  assertSupabaseEnv();

  let response = NextResponse.next({ request });

  const supabase = createServerClient<Database>(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        for (const { name, value } of cookiesToSet) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of cookiesToSet) {
          response.cookies.set(name, value, options);
        }
        // Antworten mit Auth-Cookies dürfen nicht zwischengespeichert werden.
        for (const [key, value] of Object.entries(headers)) response.headers.set(key, value);
      },
    },
  });

  // Nicht entfernen: löst den Refresh aus. getClaims prüft die Signatur des Tokens.
  const { data } = await supabase.auth.getClaims();
  const signedIn = Boolean(data?.claims);
  const path = request.nextUrl.pathname;

  if (!signedIn && isProtectedPath(path)) {
    // Nach dem Login zurück auf dieselbe Seite (wichtig für gescannte QR-Links).
    const target = loginUrl(path + request.nextUrl.search);
    return redirectKeepingCookies(new URL(target, request.url), response);
  }
  if (signedIn && (path === '/partner' || path === '/login')) {
    // Rollen stehen nicht im JWT. Der DB-Vertrag liefert die aktuelle Rolle fürs Login-Routing;
    // die Zielseiten prüfen sie selbst erneut.
    const { data: accountData, error } = await supabase.rpc('get_my_account');
    const account = error ? null : (accountData as unknown as AccountRouting | null);
    const next = safeNext(request.nextUrl.searchParams.get(NEXT_PARAM));
    const destination = loginDestination(account, next);
    // Nutzerkonten ohne Ziel bleiben, wo sie sind; die Login-Action meldet sie ab.
    if (destination) return redirectKeepingCookies(new URL(destination, request.url), response);
  }
  return response;
}

function redirectKeepingCookies(url: URL, from: NextResponse) {
  const redirect = NextResponse.redirect(url);
  for (const cookie of from.cookies.getAll()) redirect.cookies.set(cookie);
  for (const key of ['cache-control', 'expires', 'pragma']) {
    const value = from.headers.get(key);
    if (value) redirect.headers.set(key, value);
  }
  return redirect;
}

/** Muss zu PROTECTED_PREFIXES passen (ein Test prüft das), dazu die Seite für Unternehmen und Login. */
export const config = {
  matcher: [
    '/partner',
    '/angebote/:path*',
    '/einloesen/:path*',
    '/vorlagen/:path*',
    '/bewertungen/:path*',
    '/auszahlungen/:path*',
    '/profil/:path*',
    '/admin/:path*',
    '/zweiter-faktor',
    '/registrieren',
    '/antrag',
    '/login',
  ],
};
