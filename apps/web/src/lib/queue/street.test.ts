import { describe, expect, it } from 'vitest';
import type { Place, Waiter, Waitlist } from '@/lib/waitlist/types';
import { buildStreet, GAP_SIZE, peopleBeyond, visibleItems, withOwnPlace } from './street';

const waiter = (number: number): Waiter => ({
  number,
  figure: '0000000',
  category: null,
  invited: 0,
});

/** `people` Leute, davon wie in der Datenbank die ersten 120 und die letzten 240. */
function waitlist(people: number): Waitlist {
  const all = Array.from({ length: people }, (_, index) => waiter(index + 1));
  return {
    status: {
      launchAt: null,
      people,
      muenster: people,
      koeln: 0,
      nextNumber: people + 1,
      partners: 0,
    },
    figures: people > 360 ? [...all.slice(0, 120), ...all.slice(-240)] : all,
  };
}

const place = (number: number, extra: Partial<Place> = {}): Place => ({
  token: 't',
  number,
  figure: '1111111',
  city: 'koeln',
  categories: ['kochen_essen'],
  ahead: number - 1,
  behind: 0,
  invited: 1,
  confirmed: false,
  unconfirmedEmail: null,
  ...extra,
});

/** Kurzform der Schlange: Nummern, `(n)` für ein Schild, `*` für den eigenen Platz. */
const sketch = (list: Waitlist, own: Place | null) =>
  buildStreet(list, own).items.map((item) =>
    item.kind === 'gap' ? `(${item.count})` : `${item.waiter.number}${item.own ? '*' : ''}`,
  );

describe('withOwnPlace', () => {
  it('stellt sich hinten an, solange der Stand den Platz noch nicht kennt', () => {
    const { status, figures } = withOwnPlace(waitlist(3), place(4));
    expect(figures.map(({ number }) => number)).toEqual([1, 2, 3, 4]);
    expect(status).toMatchObject({ people: 4, muenster: 3, koeln: 1, nextNumber: 5 });
  });

  it('zählt niemanden doppelt und zeigt die eigene Figur sofort', () => {
    const { status, figures } = withOwnPlace(waitlist(4), place(4));
    expect(status.people).toBe(4);
    expect(figures[3]).toEqual({
      number: 4,
      figure: '1111111',
      category: 'kochen_essen',
      invited: 1,
    });
  });
});

describe('buildStreet', () => {
  it('zeigt eine leere und eine kurze Schlange', () => {
    expect(buildStreet(waitlist(0), null)).toEqual({ items: [], length: 0, own: null, people: 0 });
    expect(sketch(waitlist(3), place(2))).toEqual(['1', '2*', '3']);
    expect(buildStreet(waitlist(3), place(2)).own).toBe(1);
  });

  it('setzt bei langer Schlange ein Schild in die Mitte', () => {
    const street = buildStreet(waitlist(1000), null);
    expect(street.items[120]).toEqual({ kind: 'gap', at: 120, size: GAP_SIZE, count: 640 });
    expect(street.length).toBe(360 + GAP_SIZE);
    expect(street.items.at(-1)).toMatchObject({ waiter: { number: 1000 }, at: 359 + GAP_SIZE });
  });

  it('lässt den eigenen Platz in der Mitte sichtbar', () => {
    const list = withOwnPlace(waitlist(1000), place(400));
    const items = sketch(list, place(400));
    expect(items.slice(119, 124)).toEqual(['120', '(279)', '400*', '(360)', '761']);
  });

  it('verliert niemanden, egal wo der eigene Platz liegt', () => {
    for (const number of [1, 120, 121, 122, 400, 759, 760, 761, 1000, 1001]) {
      const own = place(number);
      const list = withOwnPlace(waitlist(1000), own);
      const total = buildStreet(list, own).items.reduce(
        (sum, item) => sum + (item.kind === 'gap' ? item.count : 1),
        0,
      );
      expect(total, String(number)).toBe(list.status.people);
    }
  });
});

describe('visibleItems', () => {
  it('liefert nur den Ausschnitt', () => {
    const street = buildStreet(waitlist(50), null);
    expect(visibleItems(street, 10, 12).map(({ at }) => at)).toEqual([9, 10, 11, 12]);
  });
});

describe('peopleBeyond', () => {
  it('zählt alle weiter hinten, auch die auf dem Schild', () => {
    const street = buildStreet(waitlist(1000), null);
    expect(peopleBeyond(street, 0)).toBe(1000);
    expect(peopleBeyond(street, 14)).toBe(986);
    expect(peopleBeyond(street, 200)).toBe(1000 - 120 - 640 - 75);
    expect(peopleBeyond(street, street.length)).toBe(0);
  });
});
