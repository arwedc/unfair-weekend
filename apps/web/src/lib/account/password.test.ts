import { describe, expect, it } from 'vitest';
import { getMessages } from '@/lib/i18n/messages';
import {
  authFailure,
  cleanEmailCode,
  isFreshEmailSession,
  loginError,
  newPasswordError,
  revealsAccount,
} from './password';

const t = getMessages('de');
const now = Date.parse('2026-12-25T12:00:00Z');
const secondsAgo = (seconds: number) => now / 1000 - seconds;

describe('cleanEmailCode', () => {
  it('nimmt den Code so, wie er kopiert wird', () => {
    expect(cleanEmailCode(' 123 456 ')).toBe('123456');
    expect(cleanEmailCode('123-456\n')).toBe('123456');
    expect(cleanEmailCode(null)).toBe('');
  });
});

describe('revealsAccount', () => {
  it('erkennt Fehler, die es nur bei vorhandenen Konten gibt', () => {
    expect(revealsAccount({ code: 'over_email_send_rate_limit' })).toBe(true);
    expect(revealsAccount({ code: 'email_address_not_authorized' })).toBe(true);
    expect(revealsAccount({ code: 'email_address_invalid' })).toBe(true);
    expect(revealsAccount({ code: 'over_request_rate_limit' })).toBe(false);
    expect(revealsAccount({})).toBe(false);
  });
});

describe('newPasswordError', () => {
  it('unterscheidet altes, einfaches und geleaktes Passwort', () => {
    const m = t.account.errors;
    expect(newPasswordError({ code: 'same_password' }, t)).toBe(m.samePassword);
    expect(newPasswordError({ code: 'weak_password', reasons: ['characters'] }, t)).toBe(
      m.weakPassword,
    );
    expect(newPasswordError({ code: 'weak_password', reasons: ['pwned'] }, t)).toBe(
      m.leakedPassword,
    );
    expect(newPasswordError({ code: 'weak_password' }, t)).toBe(m.weakPassword);
  });

  it('lässt alles andere dem Formular', () => {
    expect(newPasswordError({ code: 'unexpected_failure' }, t)).toBeNull();
    expect(authFailure({ code: 'unexpected_failure' }, t)).toBe(t.account.errors.failed);
    expect(authFailure({ code: 'over_request_rate_limit' }, t)).toBe(t.account.errors.tooMany);
  });
});

describe('loginError', () => {
  it('sagt nur bei falschen Daten, dass etwas nicht stimmt', () => {
    expect(loginError({ code: 'invalid_credentials' }, t)).toBe(t.common.login.wrong);
    expect(loginError({ code: 'email_not_confirmed' }, t)).toBe(t.common.login.notConfirmed);
    expect(loginError({ code: 'over_request_rate_limit' }, t)).toBe(t.account.errors.tooMany);
    // Server nicht erreichbar: Der Fehler hat keinen Code.
    expect(loginError({}, t)).toBe(t.account.errors.failed);
  });
});

describe('isFreshEmailSession', () => {
  it('gilt kurz nach dem Code aus der E-Mail', () => {
    expect(isFreshEmailSession([{ method: 'otp', timestamp: secondsAgo(30) }], now)).toBe(true);
    expect(isFreshEmailSession([{ method: 'recovery', timestamp: secondsAgo(30) }], now)).toBe(
      true,
    );
  });

  it('gilt nicht für alte Codes und nicht für eine Anmeldung mit Passwort', () => {
    expect(isFreshEmailSession([{ method: 'otp', timestamp: secondsAgo(3600) }], now)).toBe(false);
    expect(isFreshEmailSession([{ method: 'password', timestamp: secondsAgo(5) }], now)).toBe(
      false,
    );
  });

  it('gilt nicht, wenn Angaben fehlen', () => {
    expect(isFreshEmailSession(undefined, now)).toBe(false);
    expect(isFreshEmailSession(['otp'], now)).toBe(false);
    expect(isFreshEmailSession([{ method: 'otp' }], now)).toBe(false);
  });
});
