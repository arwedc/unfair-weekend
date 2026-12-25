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

const EMPTY: PaymentTotals = {
  bookings: 0,
  gross_cents: 0,
  refunded_cents: 0,
  paid_out_cents: 0,
  commission_cents: 0,
};

const dateKey = (date: Date) => date.toISOString().slice(0, 10);

/**
 * Alle Wochen des Zeitraums, auch die ohne Bewegung. `get_admin_payment_metrics` lässt leere Wochen
 * weg; im Diagramm fehlten sonst Lücken, und zwei Monate sähen aus wie zwei Wochen.
 */
export function fillWeeks(
  range: { from: string; to: string },
  weeks: readonly PaymentWeek[],
): PaymentWeek[] {
  const known = new Map(weeks.map((week) => [week.week_start, week]));
  const monday = new Date(`${range.from}T00:00:00Z`);
  monday.setUTCDate(monday.getUTCDate() - ((monday.getUTCDay() + 6) % 7));
  const filled: PaymentWeek[] = [];
  while (dateKey(monday) <= range.to) {
    const week_start = dateKey(monday);
    filled.push(known.get(week_start) ?? { week_start, ...EMPTY });
    monday.setUTCDate(monday.getUTCDate() + 7);
  }
  return filled;
}

/**
 * Runde Werte für die Achse, von 0 bis über den größten Wert, höchstens vier Schritte.
 * @param smallest kleinster sinnvoller Schritt, z. B. 1 Buchung oder 100 Cent.
 */
export function axisTicks(max: number, smallest = 1): number[] {
  const target = Math.max(max / 4, smallest);
  const magnitude = 10 ** Math.floor(Math.log10(target));
  const step =
    [1, 2, 5, 10].map((factor) => factor * magnitude).find((value) => value >= target) ?? target;
  const count = Math.max(1, Math.ceil(max / step));
  return Array.from({ length: count + 1 }, (_, index) => index * step);
}
