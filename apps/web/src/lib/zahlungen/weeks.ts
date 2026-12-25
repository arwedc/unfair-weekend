export interface PaymentTotals {
  bookings: number;
  gross_cents: number;
  refunded_cents: number;
  paid_out_cents: number;
  commission_cents: number;
}

export interface PaymentWeek extends PaymentTotals {
  /** Montag der Woche als `YYYY-MM-DD`. */
  week_start: string;
}

export const NO_PAYMENTS: PaymentTotals = {
  bookings: 0,
  gross_cents: 0,
  refunded_cents: 0,
  paid_out_cents: 0,
  commission_cents: 0,
};
