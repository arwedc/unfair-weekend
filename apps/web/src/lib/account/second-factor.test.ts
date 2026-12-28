import { describe, expect, it } from 'vitest';
import { checkFactorCode, cleanFactorCode } from './second-factor';

describe('cleanFactorCode', () => {
  it.each([
    ['123456', '123456'],
    [' 123 456 ', '123456'],
    ['123-456', '123456'],
    ['000000', '000000'],
  ])('liest %j', (input, code) => {
    expect(cleanFactorCode(input)).toBe(code);
  });

  it.each(['', '12345', '1234567', '12345a', null, undefined])('lehnt %j ab', (input) => {
    expect(cleanFactorCode(input)).toBeNull();
  });
});

describe('checkFactorCode', () => {
  /** Antwortet je Gerät mit dem hinterlegten Fehler, ohne Eintrag mit Erfolg. */
  function fakeMfa(errors: Record<string, string>) {
    const asked: string[] = [];
    return {
      asked,
      challengeAndVerify: ({ factorId }: { factorId: string }) => {
        asked.push(factorId);
        const code = errors[factorId];
        return Promise.resolve({ error: code ? { code } : null });
      },
    };
  }

  it('findet das passende Gerät und hört dann auf', async () => {
    const mfa = fakeMfa({ alt: 'mfa_verification_failed' });
    await expect(checkFactorCode(mfa, ['alt', 'neu', 'drittes'], '123456')).resolves.toBe('ok');
    expect(mfa.asked).toEqual(['alt', 'neu']);
  });

  it('meldet einen falschen Code erst, wenn er zu keinem Gerät passt', async () => {
    const mfa = fakeMfa({ a: 'mfa_verification_failed', b: 'mfa_verification_failed' });
    await expect(checkFactorCode(mfa, ['a', 'b'], '123456')).resolves.toBe('wrong');
  });

  it('fragt nach zu vielen Versuchen nicht weiter', async () => {
    const mfa = fakeMfa({ a: 'over_request_rate_limit' });
    await expect(checkFactorCode(mfa, ['a', 'b'], '123456')).resolves.toBe('tooMany');
    expect(mfa.asked).toEqual(['a']);
  });

  it('nennt eine Störung nicht „falscher Code“', async () => {
    const mfa = fakeMfa({ a: 'unexpected_failure' });
    await expect(checkFactorCode(mfa, ['a'], '123456')).resolves.toBe('failed');
    await expect(checkFactorCode(mfa, [], '123456')).resolves.toBe('failed');
  });
});
