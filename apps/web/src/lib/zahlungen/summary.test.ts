import { describe, expect, it } from 'vitest';
import { payoutTotals } from './summary';

type Row = Parameters<typeof payoutTotals>[0][number];

const booking = (extra: Partial<Row> = {}): Row => ({
  amount_cents: 4000,
  payout_cents: 3400,
  status: 'bezahlt',
  refund_status: null as unknown as Row['refund_status'],
  transfer_status: null as unknown as Row['transfer_status'],
  ...extra,
});

describe('payoutTotals', () => {
  it('trennt überwiesen, offen und erstattet', () => {
    const totals = payoutTotals([
      booking(),
      booking({ status: 'no_show' }),
      booking({ status: 'ausgezahlt', transfer_status: 'ueberwiesen' }),
      booking({ status: 'erstattet', refund_status: 'erstattet' }),
    ]);
    expect(totals.paidOut).toEqual({ cents: 3400, bookings: 1 });
    expect(totals.open).toEqual({ cents: 6800, bookings: 2 });
    expect(totals.refunded).toEqual({ cents: 4000, bookings: 1 });
  });

  it('zählt eine laufende oder gescheiterte Erstattung nirgends mit', () => {
    const totals = payoutTotals([
      booking({ status: 'storniert', refund_status: 'angefragt' }),
      booking({ status: 'storniert', refund_status: 'fehlgeschlagen' }),
    ]);
    expect(totals.open.bookings + totals.refunded.bookings + totals.paidOut.bookings).toBe(0);
  });

  it('ohne Buchungen ist alles null', () => {
    expect(payoutTotals([]).open).toEqual({ cents: 0, bookings: 0 });
  });
});
