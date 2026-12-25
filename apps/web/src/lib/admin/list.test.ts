import { describe, expect, it } from 'vitest';
import { likePattern, listHref, pageCount, PARAM, readOption, readPage, readParam } from './list';

describe('Suchparameter lesen', () => {
  it('nimmt den ersten Wert, ohne Leerzeichen und höchstens 100 Zeichen', () => {
    expect(readParam({ suche: '  Mia ' }, PARAM.search)).toBe('Mia');
    expect(readParam({ suche: ['a', 'b'] }, PARAM.search)).toBe('a');
    expect(readParam({}, PARAM.search)).toBe('');
    expect(readParam({ suche: 'x'.repeat(500) }, PARAM.search)).toHaveLength(100);
  });

  it('fällt bei unbekannten Ansichten auf die erste zurück', () => {
    const views = ['aktuell', 'vorbei'] as const;
    expect(readOption({ ansicht: 'vorbei' }, PARAM.view, views)).toBe('vorbei');
    expect(readOption({ ansicht: 'quatsch' }, PARAM.view, views)).toBe('aktuell');
    expect(readOption({}, PARAM.view, views)).toBe('aktuell');
  });

  it('liest nur sinnvolle Seitenzahlen', () => {
    expect(readPage({ seite: '3' })).toBe(3);
    for (const seite of ['0', '-1', '1.5', 'abc', '99999999', undefined]) {
      expect(readPage({ seite }), String(seite)).toBe(1);
    }
  });
});

describe('listHref', () => {
  it('lässt leere Werte und Seite 1 weg', () => {
    expect(listHref('/admin/nutzer', { suche: '', seite: 1, gesperrt: null })).toBe(
      '/admin/nutzer',
    );
    expect(listHref('/admin/nutzer', { suche: 'a&b', seite: 2 })).toBe(
      '/admin/nutzer?suche=a%26b&seite=2',
    );
  });
});

describe('pageCount', () => {
  it('zeigt immer mindestens eine Seite', () => {
    expect(pageCount(0)).toBe(1);
    expect(pageCount(25)).toBe(1);
    expect(pageCount(26)).toBe(2);
  });
});

describe('likePattern', () => {
  it('nimmt Platzhalter wörtlich', () => {
    expect(likePattern('50 % auf_alles\\')).toBe('%50 \\% auf\\_alles\\\\%');
  });
});
