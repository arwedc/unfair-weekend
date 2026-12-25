const DAY_MS = 24 * 60 * 60 * 1000;

/** Rechnet mit Kalendertagen (`YYYY-MM-DD`). In UTC, damit die Zeitumstellung nichts verschiebt. */
export function addDays(day: string, days: number): string {
  return new Date(Date.parse(`${day}T00:00:00Z`) + days * DAY_MS).toISOString().slice(0, 10);
}

/** Montag der Woche, in der der Tag liegt. */
export function mondayOf(day: string): string {
  const weekday = new Date(`${day}T00:00:00Z`).getUTCDay();
  return addDays(day, -((weekday + 6) % 7));
}

/**
 * Alle Wochen des Zeitraums, auch die ohne Ereignisse. Die Datenbank lässt leere Wochen weg. Im
 * Diagramm fehlten sonst Lücken, und zwei Monate sähen aus wie zwei Wochen.
 * @param empty Werte einer Woche, in der nichts war.
 */
export function fillWeeks<Values extends object>(
  range: { from: string; to: string },
  weeks: readonly (Values & { week_start: string })[],
  empty: Values,
): (Values & { week_start: string })[] {
  const known = new Map(weeks.map((week) => [week.week_start, week]));
  const filled: (Values & { week_start: string })[] = [];
  for (let start = mondayOf(range.from); start <= range.to; start = addDays(start, 7)) {
    filled.push(known.get(start) ?? { ...empty, week_start: start });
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
