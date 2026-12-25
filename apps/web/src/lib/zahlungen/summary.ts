import type { RpcRow } from '@repo/shared';

type Booking = Pick<
  RpcRow<'get_location_bookings'>,
  'amount_cents' | 'payout_cents' | 'status' | 'refund_status' | 'transfer_status'
>;

export interface PayoutTotal {
  cents: number;
  bookings: number;
}

export interface PayoutTotals {
  paidOut: PayoutTotal;
  open: PayoutTotal;
  refunded: PayoutTotal;
}

/** Kommt für diese Buchung noch Geld? Gleiche Regel wie `private.enqueue_due_payouts`. */
export function awaitsPayout(booking: Booking): boolean {
  return !booking.refund_status && !booking.transfer_status && booking.status !== 'erstattet';
}

/** Summen über die geladenen Buchungen: überwiesen, noch offen, an Gäste erstattet. */
export function payoutTotals(bookings: readonly Booking[]): PayoutTotals {
  const total = (rows: readonly Booking[], cents: (booking: Booking) => number): PayoutTotal => ({
    cents: rows.reduce((sum, booking) => sum + cents(booking), 0),
    bookings: rows.length,
  });
  return {
    paidOut: total(
      bookings.filter((booking) => booking.transfer_status === 'ueberwiesen'),
      (booking) => booking.payout_cents,
    ),
    open: total(bookings.filter(awaitsPayout), (booking) => booking.payout_cents),
    refunded: total(
      bookings.filter((booking) => booking.refund_status === 'erstattet'),
      (booking) => booking.amount_cents,
    ),
  };
}
