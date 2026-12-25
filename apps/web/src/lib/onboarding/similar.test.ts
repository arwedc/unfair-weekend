import { describe, expect, it } from 'vitest';
import { similarities, type ComparableLocation } from './similar';

const cafe: ComparableLocation = {
  id: '1',
  name: 'Café Morgenrot',
  street: 'Hammer Straße 21',
  postal_code: '48153',
  phone: '0251 000101',
};

describe('similarities', () => {
  it('erkennt dieselbe Adresse und Nummer in anderer Schreibweise', () => {
    expect(
      similarities(cafe, {
        id: '2',
        name: 'Bäckerei Sonne',
        street: 'Hammer Str. 21',
        postal_code: '48153',
        phone: '+49 (251) 000-101',
      }),
    ).toEqual(['address', 'phone']);
  });

  it('erkennt einen Namen mit Zusatz', () => {
    expect(
      similarities(cafe, {
        id: '2',
        name: 'Café Morgenrot Münster',
        street: 'Domplatz 1',
        postal_code: '48143',
        phone: null,
      }),
    ).toEqual(['name']);
  });

  it('meldet nichts bei fehlender Nummer, kurzem Namen oder anderer Hausnummer', () => {
    expect(
      similarities(
        { ...cafe, name: 'Bar', phone: null },
        { id: '2', name: 'Barista', street: 'Hammer Straße 2', postal_code: '48153', phone: null },
      ),
    ).toEqual([]);
  });
});
