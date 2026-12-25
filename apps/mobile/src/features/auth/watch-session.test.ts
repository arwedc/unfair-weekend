/**
 * Prüft die Anmeldung gegen die echte Supabase-Bibliothek, nur Netz und Speicher sind nachgebaut.
 * So fällt auch auf, wenn ein Update das Verhalten ohne Netz ändert.
 */
import { createClient, type Session } from '@supabase/supabase-js';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { parseStoredSession } from './account';
import { watchSession } from './watch-session';

const KEY = 'sb-test-auth-token';
const HOUR = 3600;

function storedSession(expiresInSeconds: number, id = 'u1'): Session {
  return {
    access_token: `token-${id}`,
    refresh_token: `refresh-${id}`,
    token_type: 'bearer',
    expires_in: HOUR,
    expires_at: Math.floor(Date.now() / 1000) + expiresInSeconds,
    user: { id, aud: 'authenticated', app_metadata: {}, user_metadata: {}, created_at: '' },
  };
}

function setup(session: Session | null, fetch: typeof globalThis.fetch) {
  const memory = new Map<string, string>();
  if (session) memory.set(KEY, JSON.stringify(session));
  const client = createClient('https://test.supabase.co', 'sb_publishable_test', {
    auth: {
      storageKey: KEY,
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: false,
      storage: {
        getItem: (key) => Promise.resolve(memory.get(key) ?? null),
        setItem: (key, value) => {
          memory.set(key, value);
          return Promise.resolve();
        },
        removeItem: (key) => {
          memory.delete(key);
          return Promise.resolve();
        },
      },
    },
    global: { fetch },
  });

  /** Was die App nacheinander zu sehen bekommt: die Nutzer-ID oder null. */
  const seen: (string | null)[] = [];
  const onSignedOut = vi.fn();
  const stop = watchSession(
    {
      subscribe: (listener) => {
        const { data } = client.auth.onAuthStateChange(listener);
        return () => data.subscription.unsubscribe();
      },
      loadStored: () => Promise.resolve(parseStoredSession(memory.get(KEY) ?? null)),
    },
    { onSession: (current) => seen.push(current?.user.id ?? null), onSignedOut },
  );
  return { client, memory, seen, onSignedOut, stop };
}

const noNetwork = () => Promise.reject(new TypeError('Network request failed'));
const reply = (status: number, body: unknown) =>
  Promise.resolve(
    new Response(JSON.stringify(body), {
      status,
      headers: { 'content-type': 'application/json' },
    }),
  );

beforeEach(() => {
  vi.useFakeTimers();
  vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('watchSession', () => {
  it('meldet eine gültige Session', async () => {
    const { seen, stop } = setup(storedSession(HOUR), noNetwork);
    await vi.advanceTimersByTimeAsync(100);
    expect(seen.at(-1)).toBe('u1');
    stop();
  });

  it('meldet ohne gespeicherte Session „nicht angemeldet“', async () => {
    const { seen, onSignedOut, stop } = setup(null, noNetwork);
    await vi.advanceTimersByTimeAsync(100);
    expect(seen).toEqual([null]);
    expect(onSignedOut).not.toHaveBeenCalled();
    stop();
  });

  it('behält eine abgelaufene Session, wenn das Netz fehlt, und zeigt sie sofort', async () => {
    const { seen, memory, onSignedOut, stop } = setup(storedSession(-HOUR), noNetwork);
    await vi.advanceTimersByTimeAsync(50);
    expect(seen).toEqual(['u1']);

    // Bis hierhin hat Supabase aufgegeben und „keine Session“ gemeldet.
    await vi.advanceTimersByTimeAsync(60_000);
    expect(seen).not.toContain(null);
    expect(memory.has(KEY)).toBe(true);
    expect(onSignedOut).not.toHaveBeenCalled();
    stop();
  });

  it('erneuert die Session, sobald das Netz wieder da ist', async () => {
    let online = false;
    const fresh = storedSession(HOUR);
    const { seen, client, stop } = setup(storedSession(-HOUR), () =>
      online ? reply(200, { ...fresh, access_token: 'neu' }) : noNetwork(),
    );
    await vi.advanceTimersByTimeAsync(60_000);
    online = true;
    await vi.advanceTimersByTimeAsync(120_000);
    const { data } = await client.auth.getSession();
    expect(data.session?.access_token).toBe('neu');
    expect(seen.at(-1)).toBe('u1');
    stop();
  });

  it('meldet ab, wenn der Server die Session ablehnt', async () => {
    const { seen, memory, onSignedOut, stop } = setup(storedSession(-HOUR), () =>
      reply(400, { code: 'refresh_token_not_found', message: 'Invalid Refresh Token' }),
    );
    await vi.advanceTimersByTimeAsync(5_000);
    expect(seen.at(-1)).toBeNull();
    expect(memory.has(KEY)).toBe(false);
    expect(onSignedOut).toHaveBeenCalled();
    stop();
  });

  it('meldet das Abmelden auch ohne Netz', async () => {
    const { seen, client, onSignedOut, stop } = setup(storedSession(HOUR), noNetwork);
    await vi.advanceTimersByTimeAsync(100);
    await client.auth.signOut({ scope: 'local' });
    expect(seen.at(-1)).toBeNull();
    expect(onSignedOut).toHaveBeenCalledTimes(1);
    stop();
  });

  it('meldet nach dem Beenden nichts mehr', async () => {
    const { seen, stop } = setup(storedSession(HOUR), noNetwork);
    stop();
    await vi.advanceTimersByTimeAsync(100);
    expect(seen).toEqual([]);
  });
});
