import { describe, expect, it } from 'vitest';
import { buildBoard, type OfferRow } from './board';

const row = (id: string, patch: Partial<OfferRow> = {}): OfferRow => ({
  id,
  title: `Angebot ${id}`,
  category: 'kochen_essen',
  type: 'einzeltermin',
  starts_at: '2027-02-06T18:00:00Z',
  ends_at: '2027-02-06T21:00:00Z',
  free_seats: 4,
  deal_price_cents: 3900,
  original_price_cents: 6500,
  discount_percent: 40,
  company_name: 'Kochschule',
  lat: 51.9625,
  lng: 7.628,
  ...patch,
});
const COLOGNE = { lat: 50.94, lng: 6.95 };

describe('buildBoard', () => {
  it('ordnet jedes Angebot der nächsten Stadt zu und lässt weit Entferntes weg', () => {
    const board = buildBoard(
      [
        row('ms'),
        row('telgte', { lat: 51.98, lng: 7.785 }),
        row('k', COLOGNE),
        row('vilnius', { lat: 54.6872, lng: 25.2797 }),
        row('ohne', { lat: null, lng: null }),
      ],
      true,
    );
    expect(board.muenster.offers.map(({ id }) => id)).toEqual(['ms', 'telgte']);
    expect(board.koeln.offers.map(({ id }) => id)).toEqual(['k']);
  });

  it('zeigt höchstens fünf je Stadt, jedes Angebot einmal, und zählt den Rest', () => {
    const rows = [
      row('a'),
      row('a2', { title: 'Angebot a' }),
      ...['b', 'c', 'd', 'e', 'f', 'g'].map((id) => row(id)),
    ];
    const { muenster, koeln } = buildBoard(rows, true);
    expect(muenster.offers.map(({ id }) => id)).toEqual(['a', 'b', 'c', 'd', 'e']);
    expect(muenster.more).toBe(3);
    expect(koeln).toEqual({ offers: [], more: 0 });
    expect(buildBoard(rows, false).muenster.more).toBeNull();
  });

  it('nennt beim Zeitraum das Ende', () => {
    const { offers } = buildBoard(
      [row('termin'), row('woche', { type: 'zeitraum' })],
      true,
    ).muenster;
    expect(offers.map(({ at, until }) => [at, until])).toEqual([
      ['2027-02-06T18:00:00Z', false],
      ['2027-02-06T21:00:00Z', true],
    ]);
  });
});
