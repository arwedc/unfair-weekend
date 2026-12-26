import { describe, expect, it } from 'vitest';
import { scrubErrorReport, scrubText } from './error-report';

describe('scrubText', () => {
  it.each([
    ['Konto mia.muster+1@example.com fehlt', 'Konto [E-Mail] fehlt'],
    ['Code K7Q-4MX ungültig', 'Code [Code] ungültig'],
    [`Token ${'aB3_-'.repeat(8)}xyz`, 'Token [Code]'],
    ['/einloesen/abc123', '/einloesen/[Code]'],
    [
      'GET https://x.supabase.co/rest/v1/profiles?email=eq.a',
      'GET https://x.supabase.co/rest/v1/profiles',
    ],
    ['unfairweekend://auth/callback#access_token=geheim', 'unfairweekend://auth/callback'],
    ['Bearer eyJhbGciOi.eyJzdWIi.sig_-1', 'Bearer [Token]'],
    ['Code 482913 falsch', 'Code [Zahl] falsch'],
  ])('%s', (input, expected) => {
    expect(scrubText(input)).toBe(expected);
  });

  it('lässt technische Angaben stehen', () => {
    const text =
      "TypeError: Cannot read properties of undefined (reading 'id') at CodeCard.tsx:120:15";
    expect(scrubText(text)).toBe(text);
    expect(scrubText('123e4567-e89b-12d3-a456-426614174000')).toBe(
      '123e4567-e89b-12d3-a456-426614174000',
    );
  });
});

describe('scrubErrorReport', () => {
  it('wirft Person, Anfrage und Verlauf weg und säubert den Rest', () => {
    const clean = scrubErrorReport({
      event_id: '0123456789abcdef0123456789abcdef',
      user: { email: 'a@example.com', ip_address: '{{auto}}' },
      request: { url: 'https://kiepn.example/login', cookies: { a: 'b' } },
      breadcrumbs: [{ message: 'Klick auf Mia' }],
      extra: { args: ['geheim'] },
      server_name: 'macbook-von-mia',
      exception: {
        values: [
          { type: 'Error', value: 'a@example.com fehlt', stacktrace: { frames: [{ lineno: 12 }] } },
        ],
      },
      contexts: { device: { model: 'iPhone 16' }, os: { name: 'iOS', version: '26.1' } },
    });
    expect(clean).toEqual({
      event_id: '0123456789abcdef0123456789abcdef',
      exception: {
        values: [
          { type: 'Error', value: '[E-Mail] fehlt', stacktrace: { frames: [{ lineno: 12 }] } },
        ],
      },
      contexts: { device: { model: 'iPhone 16' }, os: { name: 'iOS', version: '26.1' } },
    });
  });

  it('kommt mit Zyklen zurecht', () => {
    const loop: Record<string, unknown> = { a: 1 };
    loop.self = loop;
    expect(() => scrubErrorReport({ contexts: loop })).not.toThrow();
  });
});
