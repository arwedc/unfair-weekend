import { describe, expect, it } from 'vitest';
import { isPhoneLike, normalizeWebsite, sameAddress } from './form';

describe('sameAddress', () => {
  const address = { street: 'Prinzipalmarkt 13', postal_code: '48143', city: 'Münster' };

  it('ignoriert Leerzeichen und Groß-/Kleinschreibung', () => {
    expect(sameAddress(address, { ...address, street: ' prinzipalmarkt  13 ' })).toBe(true);
  });

  it('bemerkt jede echte Änderung', () => {
    expect(sameAddress(address, { ...address, street: 'Prinzipalmarkt 14' })).toBe(false);
    expect(sameAddress(address, { ...address, postal_code: '48145' })).toBe(false);
    expect(sameAddress(address, { ...address, city: 'Telgte' })).toBe(false);
  });
});

describe('normalizeWebsite', () => {
  it('ergänzt https:// und lässt vollständige Adressen, wie sie sind', () => {
    expect(normalizeWebsite(' www.cafe.de ')).toBe('https://www.cafe.de');
    expect(normalizeWebsite('cafe.de/karte?tag=1')).toBe('https://cafe.de/karte?tag=1');
    expect(normalizeWebsite('http://cafe.de')).toBe('http://cafe.de');
    expect(normalizeWebsite('https://café-münster.de')).toBe('https://café-münster.de');
    expect(normalizeWebsite('  ')).toBe('');
  });

  it.each([
    'cafe',
    '@cafe_ms',
    'info@cafe.de',
    'mailto:info@cafe.de',
    'javascript:alert(1)',
    'ftp://cafe.de',
    'kein link',
    'https://',
    'https://user:geheim@cafe.de',
  ])('lehnt „%s“ ab', (input) => {
    expect(normalizeWebsite(input)).toBeNull();
  });
});

describe('isPhoneLike', () => {
  it.each(['', '0251 123456', '+49 (0) 251 / 12 34-56', '0251–123456'])('nimmt „%s“', (input) => {
    expect(isPhoneLike(input)).toBe(true);
  });

  it.each(['ruf an', '123', '+49', '0251 123456 (Lisa)', '0251 123456; DROP'])(
    'lehnt „%s“ ab',
    (input) => {
      expect(isPhoneLike(input)).toBe(false);
    },
  );
});
