import { describe, expect, it } from 'vitest';
import { parseSupportButtons } from '../constants/support';
import { SUPPORT_ARTICLES, SUPPORT_FAQ, SUPPORT_TERMS } from '.';

const GERMAN = [
  ...SUPPORT_FAQ.de.flatMap((item) => [item.q, item.a]),
  ...SUPPORT_ARTICLES.flatMap((article) => [article.title, article.text]),
];
const ENGLISH = SUPPORT_FAQ.en.flatMap((item) => [item.q, item.a]);

describe('Häufige Fragen', () => {
  it('stehen in beiden Sprachen in derselben Reihenfolge', () => {
    expect(SUPPORT_FAQ.en.map((item) => item.id)).toEqual(SUPPORT_FAQ.de.map((item) => item.id));
  });
});

describe('Wissen des KI-Assistenten', () => {
  it('jede Kennung gibt es einmal', () => {
    for (const list of [SUPPORT_FAQ.de, SUPPORT_ARTICLES]) {
      expect(new Set(list.map((entry) => entry.id)).size).toBe(list.length);
    }
  });

  it('nennt keinen Namen der App, keine Adressen und kein Markdown', () => {
    for (const text of [...GERMAN, ...ENGLISH]) {
      expect(text).not.toMatch(/kiepn|hereinspaziert|unfair/i);
      expect(text).not.toMatch(/https?:|www\.|@|\*\*|^#|`/m);
    }
  });

  it('nennt keine Zahl, die sich im Admin-Bereich ändern lässt', () => {
    // Erlaubt ist nur, was fest in den Funktionen der Datenbank, in den Bedingungen oder bei Mistral steht.
    const fixed = [
      'ab einer Stunde vor Beginn',
      '48 Stunden nach dem Ende',
      'Höchstzahl in 24 Stunden',
      '1 bis 5 Sterne',
      'mindestens 16',
      'Mistral Small 4',
      'Mistral bewahrt Fragen und Antworten 30 Tage auf',
    ];
    for (const text of GERMAN) {
      const rest = fixed.reduce((left, phrase) => left.replaceAll(phrase, ''), text);
      expect(rest).not.toMatch(/\d/);
    }
  });

  it('jeder genannte Knopf hat auch einen englischen Namen', () => {
    const known = new Set<string>(SUPPORT_TERMS.map(([de]) => de));
    // Kein Knopf der App, sondern was der Anbieter einträgt; „Neue Angebote“ kommt mit den Push-Einstellungen.
    const other = new Set(['nicht erschienen', 'Neue Angebote']);
    const quoted = GERMAN.flatMap((text) => [...text.matchAll(/„([^“]+)“/g)].map((m) => m[1]!));
    expect(quoted.filter((name) => !known.has(name) && !other.has(name))).toEqual([]);
  });
});

describe('parseSupportButtons', () => {
  it('liest bekannte Knöpfe und lässt alles andere weg', () => {
    expect(
      parseSupportButtons([
        { kind: 'buchung', voucher_id: 'v1' },
        { kind: 'einstellungen', url: 'https://boese.example' },
        { kind: 'buchung' },
        { kind: 'gibt_es_nicht' },
        { kind: 'toString' },
        'buchungen',
        null,
      ]),
    ).toEqual([{ kind: 'buchung', voucher_id: 'v1' }, { kind: 'einstellungen' }]);
  });

  it('verträgt alles, was keine Liste ist', () => {
    for (const value of [null, undefined, {}, 'x', 1])
      expect(parseSupportButtons(value)).toEqual([]);
  });
});
