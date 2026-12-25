import { describe, expect, it } from 'vitest';
import { loginUrl, safeNext } from './safe-redirect';

describe('safeNext', () => {
  it('lässt Pfade der eigenen Website durch', () => {
    for (const path of ['/angebote', '/einloesen/K7Q-4MX', '/angebote?status=aktiv#liste']) {
      expect(safeNext(path)).toBe(path);
    }
  });

  it('lehnt fremde Adressen ab', () => {
    for (const value of [
      'https://boese.de',
      'javascript:alert(1)',
      '//boese.de',
      '/\\boese.de',
      'boese.de',
    ]) {
      expect(safeNext(value), value).toBeNull();
    }
  });

  it('lehnt Zeichen ab, die der Browser entfernt oder umdeutet', () => {
    for (const value of [
      '/\t/boese.de',
      '/\n/boese.de',
      '/\r/boese.de',
      '\t//boese.de',
      ' //boese.de',
      '/a\\..\\\\boese.de',
    ]) {
      expect(safeNext(value), JSON.stringify(value)).toBeNull();
    }
  });

  it('lehnt Pfade ab, die erst nach dem Auflösen nach außen zeigen', () => {
    expect(safeNext('/a/..//boese.de')).toBeNull();
    expect(safeNext('/.//boese.de')).toBeNull();
  });

  it('führt nie zurück auf den Login', () => {
    expect(safeNext('/login')).toBeNull();
    expect(safeNext('/login?weiter=/login')).toBeNull();
    expect(safeNext('/a/../login')).toBeNull();
  });

  it('lehnt alles ab, was kein kurzer Text ist', () => {
    for (const value of [null, undefined, 42, '', `/${'a'.repeat(300)}`]) {
      expect(safeNext(value)).toBeNull();
    }
  });
});

describe('loginUrl', () => {
  it('hängt nur gültige Ziele an', () => {
    expect(loginUrl('/einloesen/abc')).toBe('/login?weiter=%2Feinloesen%2Fabc');
    expect(loginUrl('//boese.de')).toBe('/login');
    expect(loginUrl(null, 'kein-admin')).toBe('/login?grund=kein-admin');
  });
});
