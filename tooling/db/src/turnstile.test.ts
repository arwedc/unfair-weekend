/** Tests der Bot-Prüfung aus supabase/functions/_shared/turnstile.ts (ohne Deno, ohne Netz). */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { passedTurnstile, visitorIp } from '../../../supabase/functions/_shared/turnstile.ts';

const answer = (body: unknown) => vi.fn<typeof fetch>(() => Promise.resolve(Response.json(body)));
afterEach(() => vi.restoreAllMocks());

describe('passedTurnstile', () => {
  it('schickt Geheimnis, Ergebnis und Adresse an Cloudflare', async () => {
    const fetcher = answer({ success: true });
    expect(await passedTurnstile('geheim', 'ergebnis', '203.0.113.9', fetcher)).toBe(true);
    const [url, init] = fetcher.mock.calls[0]!;
    expect(url).toBe('https://challenges.cloudflare.com/turnstile/v0/siteverify');
    expect((init!.body as URLSearchParams).toString()).toBe(
      'secret=geheim&response=ergebnis&remoteip=203.0.113.9',
    );
  });

  it('ohne brauchbares Ergebnis wird gar nicht erst gefragt', async () => {
    const fetcher = answer({ success: true });
    for (const token of [undefined, null, '', 42, 'x'.repeat(2049)]) {
      expect(await passedTurnstile('geheim', token, null, fetcher)).toBe(false);
    }
    expect(fetcher).not.toHaveBeenCalled();
  });

  it('abgelehnt, unlesbar oder Cloudflare nicht erreichbar: nicht bestanden', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    const refused = answer({ success: false, 'error-codes': ['timeout-or-duplicate'] });
    expect(await passedTurnstile('geheim', 'alt', null, refused)).toBe(false);
    expect(log).not.toHaveBeenCalled();
    const broken = vi.fn<typeof fetch>(() => Promise.resolve(new Response('<html>')));
    expect(await passedTurnstile('geheim', 'x', null, broken)).toBe(false);
    const offline = vi.fn<typeof fetch>(() => Promise.reject(new Error('offline')));
    expect(await passedTurnstile('geheim', 'x', null, offline)).toBe(false);
  });

  it('ein falsches Geheimnis steht im Protokoll, aber nicht im Klartext', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    const wrong = answer({ success: false, 'error-codes': ['invalid-input-secret'] });
    expect(await passedTurnstile('geheim', 'x', null, wrong)).toBe(false);
    expect(log.mock.calls.flat().join(' ')).toContain('invalid-input-secret');
    expect(log.mock.calls.flat().join(' ')).not.toContain('geheim');
  });
});

describe('visitorIp', () => {
  it('nimmt die Adresse von Cloudflare, sonst die erste aus x-forwarded-for', () => {
    const headers = {
      'cf-connecting-ip': '203.0.113.9',
      'x-forwarded-for': '198.51.100.4, 10.0.0.1',
    };
    expect(visitorIp(new Headers(headers))).toBe('203.0.113.9');
    expect(visitorIp(new Headers({ 'x-forwarded-for': headers['x-forwarded-for'] }))).toBe(
      '198.51.100.4',
    );
    expect(visitorIp(new Headers())).toBeNull();
  });
});
