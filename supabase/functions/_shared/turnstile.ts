/**
 * Prüft bei Cloudflare, ob das Ergebnis des Bot-Schutzes echt ist. Jedes gilt fünf Minuten und nur
 * einmal. Ist Cloudflare nicht erreichbar, gilt die Prüfung als nicht bestanden.
 * https://developers.cloudflare.com/turnstile/get-started/server-side-validation/
 */
const VERIFY_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';

export async function passedTurnstile(
  secret: string,
  token: unknown,
  ip: string | null,
  fetcher: typeof fetch = fetch,
): Promise<boolean> {
  // Länger als 2048 Zeichen ist laut Cloudflare kein echtes Ergebnis
  if (typeof token !== 'string' || token === '' || token.length > 2048) return false;
  const body = new URLSearchParams({ secret, response: token });
  if (ip) body.set('remoteip', ip);
  try {
    const response = await fetcher(VERIFY_URL, {
      method: 'POST',
      body,
      signal: AbortSignal.timeout(8000),
    });
    const result = (await response.json()) as { success?: boolean; 'error-codes'?: string[] };
    if (result.success !== true) {
      // Falsches Geheimnis o. Ä. soll im Protokoll auffallen, Bots nicht
      const ours = result['error-codes']?.filter((code) => code.includes('secret'));
      if (ours?.length) console.error('Turnstile falsch eingerichtet:', ours.join(', '));
    }
    return result.success === true;
  } catch (error) {
    console.error('Turnstile nicht erreichbar:', String(error));
    return false;
  }
}

/** Adresse des Besuchers, wie sie die Plattform weitergibt (gleiche Reihenfolge wie private.client_network). */
export function visitorIp(headers: Headers): string | null {
  const forwarded = headers.get('x-forwarded-for')?.split(',')[0];
  return (headers.get('cf-connecting-ip') ?? forwarded ?? '').trim() || null;
}
