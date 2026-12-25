/**
 * Prüft den Anmelde-Link mit der echten Supabase-Bibliothek in einer Umgebung ohne Web Crypto,
 * so wie in React Native.
 */
import { createClient } from '@supabase/supabase-js';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { authCodeFromUrl } from '../features/auth/account';
import { installWebCrypto } from './web-crypto';

/** Das Web Crypto von Node, bevor die Tests es entfernen. Steht hier für expo-crypto. */
const real = vi.hoisted(() => globalThis.crypto);

vi.mock('expo-crypto', () => ({
  getRandomValues: (array: Uint32Array<ArrayBuffer>) => real.getRandomValues(array),
  randomUUID: () => real.randomUUID(),
  digest: (algorithm: string, data: BufferSource) => real.subtle.digest(algorithm, data),
}));

async function sha256Base64Url(text: string): Promise<string> {
  const hash = await real.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return btoa(String.fromCharCode(...new Uint8Array(hash)))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

const requests: { url: string; body: Record<string, unknown> }[] = [];

function client() {
  const memory = new Map<string, string>();
  return createClient('https://test.supabase.co', 'sb_publishable_test', {
    auth: {
      flowType: 'pkce',
      autoRefreshToken: false,
      detectSessionInUrl: false,
      storage: {
        getItem: (key) => memory.get(key) ?? null,
        setItem: (key, value) => void memory.set(key, value),
        removeItem: (key) => void memory.delete(key),
      },
    },
    global: {
      fetch: (input, init) => {
        requests.push({
          url: String(input instanceof Request ? input.url : input),
          body: JSON.parse(typeof init?.body === 'string' ? init.body : '{}') as Record<
            string,
            unknown
          >,
        });
        return Promise.resolve(new Response('{"message":"Testserver"}', { status: 400 }));
      },
    },
  });
}

beforeEach(() => {
  requests.length = 0;
  vi.stubGlobal('crypto', undefined);
  vi.spyOn(console, 'warn').mockImplementation(() => undefined);
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('installWebCrypto', () => {
  it('lässt ein vorhandenes Web Crypto in Ruhe', () => {
    vi.stubGlobal('crypto', real);
    installWebCrypto();
    expect(globalThis.crypto).toBe(real);
  });

  it('sorgt dafür, dass der Login nur den Hash des Geheimnisses verschickt', async () => {
    installWebCrypto();
    const supabase = client();
    const { data } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: 'unfairweekend://auth/callback', skipBrowserRedirect: true },
    });
    const params = new URL(data.url ?? '').searchParams;
    expect(params.get('code_challenge_method')).toBe('s256');

    // Rücksprung mit Einmal-Code: Erst jetzt geht das Geheimnis an den Server.
    const code = authCodeFromUrl('unfairweekend://auth/callback?code=einmal');
    await supabase.auth.exchangeCodeForSession(code ?? '');
    const { auth_code, code_verifier } = requests[0]?.body ?? {};
    expect(auth_code).toBe('einmal');
    expect(await sha256Base64Url(code_verifier as string)).toBe(params.get('code_challenge'));
  });

  it('löst keinen Einmal-Code ein, den dieses Gerät nicht angefordert hat', async () => {
    installWebCrypto();
    const { data, error } = await client().auth.exchangeCodeForSession('fremder-code');
    expect(error).not.toBeNull();
    expect(data.session).toBeNull();
    expect(requests).toEqual([]);
  });
});
