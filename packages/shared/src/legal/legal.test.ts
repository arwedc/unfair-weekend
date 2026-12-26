import { describe, expect, it } from 'vitest';
import {
  isLegalPage,
  LEGAL_PAGES,
  LEGAL_RULES,
  legalDocument,
  parseLegalText,
  parseOperator,
  rulesOutOfSync,
  type LegalBlock,
  type LegalDocument,
  type LegalInput,
} from './index';

const OPERATOR = {
  name: 'Beispiel UG (haftungsbeschränkt)',
  street: 'Beispielweg 1',
  postalCode: '48143',
  city: 'Münster',
  representatives: ['Erika Beispiel'],
  register: 'Amtsgericht Münster, HRB 0',
};
const FILLED: LegalInput = { operator: OPERATOR, email: 'hallo@example.com' };
const EMPTY: LegalInput = { operator: null, email: null };

/** Alle Texte eines Dokuments, einzeln. */
function texts(page: LegalDocument): string[] {
  const ofBlock = (block: LegalBlock): string[] => {
    if (typeof block === 'string') return [block];
    if ('facts' in block) return block.facts.flatMap((fact) => [fact.label, fact.value]);
    return [...block];
  };
  return [
    page.title,
    ...(page.intro ? [page.intro] : []),
    ...page.sections.flatMap((section) => [section.title, ...section.blocks.flatMap(ofBlock)]),
  ];
}

/** Aufbau ohne Wortlaut: Abschnitte und wie viele Zeilen jeder Block hat. */
const shape = (page: LegalDocument) =>
  page.sections.map((section) => [
    section.id,
    section.blocks.map((block) => {
      if (typeof block === 'string') return 'Absatz';
      return 'facts' in block ? `Angaben ${block.facts.length}` : `Liste ${block.length}`;
    }),
  ]);

const linkTargets = (page: LegalDocument) =>
  texts(page).flatMap((text) =>
    parseLegalText(text).flatMap((part) => {
      if ('page' in part) return [part.page];
      return 'href' in part ? [part.href] : [];
    }),
  );

describe.each(LEGAL_PAGES)('%s', (name) => {
  const de = legalDocument(name, 'de', FILLED);
  const en = legalDocument(name, 'en', FILLED);

  it('ist auf Deutsch und Englisch gleich aufgebaut', () => {
    expect(shape(en)).toEqual(shape(de));
    expect(linkTargets(en)).toEqual(linkTargets(de));
  });

  it('hat eindeutige Sprungmarken und keine leeren Texte', () => {
    const ids = de.sections.map((section) => section.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const text of [...texts(de), ...texts(en)]) {
      expect(text.trim()).not.toBe('');
      expect(text).not.toMatch(/undefined|null|\s{2}/);
    }
  });

  it('verlinkt nur Seiten, die es gibt, und sichere Adressen', () => {
    for (const target of linkTargets(de)) {
      expect(target).toMatch(
        /^(https:\/\/|mailto:|konto-loeschen$|impressum$|datenschutz$|nutzungsbedingungen$|partnerbedingungen$)/,
      );
    }
  });

  it('zeigt fehlende Angaben als Platzhalter und nennt sie', () => {
    const page = legalDocument(name, 'de', EMPTY);
    expect(page.draft).toBe(true);
    const used = new Set(texts(page).flatMap((text) => text.match(/\[[^\]]+\](?!\()/g) ?? []));
    expect([...used].sort()).toEqual(page.missing.map((label) => `[${label}]`).sort());
  });
});

describe('Regeln in den Bedingungen', () => {
  it('stehen mit ihren Werten im Text', () => {
    const terms = texts(legalDocument('nutzungsbedingungen', 'de', FILLED)).join('\n');
    expect(terms).toContain(`bis ${LEGAL_RULES.cancel_deadline_hours} Stunden vor Beginn`);
    expect(terms).toContain(`${LEGAL_RULES.block_days} Tage lang`);
    const partner = texts(legalDocument('partnerbedingungen', 'de', FILLED)).join('\n');
    expect(partner).toContain(`mindestens ${LEGAL_RULES.min_discount_percent} %`);
  });

  it('findet Einstellungen, die davon abweichen', () => {
    expect(rulesOutOfSync({ ...LEGAL_RULES })).toEqual([]);
    expect(rulesOutOfSync({ ...LEGAL_RULES, block_days: 14 })).toEqual(['block_days']);
    expect(rulesOutOfSync({})).toEqual([]);
  });
});

describe('Angaben zum Betreiber', () => {
  it('liest sie aus einer Zeile JSON', () => {
    expect(parseOperator(` ${JSON.stringify(OPERATOR)} `)).toEqual(OPERATOR);
    expect(parseOperator(undefined)).toBeNull();
    expect(parseOperator('  ')).toBeNull();
  });

  it('nennt, was fehlt oder falsch geschrieben ist', () => {
    expect(() => parseOperator('{name: kaputt}')).toThrow('kein gültiges JSON');
    expect(() => parseOperator('{"name":"Beispiel UG"}')).toThrow('street, postalCode, city');
    expect(() => parseOperator(JSON.stringify({ ...OPERATOR, strasse: 'x' }))).toThrow('strasse');
  });

  it('stehen im Impressum, Freiwilliges nur mit Angabe', () => {
    const without = texts(legalDocument('impressum', 'de', FILLED));
    expect(without).toContain('Beispielweg 1\n48143 Münster');
    expect(without).not.toContain('Telefon');
    const operator = { ...OPERATOR, phone: '0251 000', vatId: 'DE000' };
    const full = texts(legalDocument('impressum', 'de', { ...FILLED, operator }));
    expect(full).toEqual(expect.arrayContaining(['Telefon', '0251 000', 'DE000']));
  });
});

describe('Verweise im Text', () => {
  it('trennt sie vom übrigen Text', () => {
    expect(
      parseLegalText('Mehr im [Impressum](impressum) und [hier](https://example.com).'),
    ).toEqual([
      { text: 'Mehr im ' },
      { text: 'Impressum', page: 'impressum' },
      { text: ' und ' },
      { text: 'hier', href: 'https://example.com' },
      { text: '.' },
    ]);
  });

  it('lässt Platzhalter in Klammern stehen', () => {
    expect(parseLegalText('Betreiber ist [Name der Firma].')).toEqual([
      { text: 'Betreiber ist [Name der Firma].' },
    ]);
  });

  it('kennt nur eigene Seiten', () => {
    expect(isLegalPage('datenschutz')).toBe(true);
    expect(isLegalPage('konto-loeschen')).toBe(false);
    expect(isLegalPage(undefined)).toBe(false);
  });
});
