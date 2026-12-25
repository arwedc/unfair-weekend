import { describe, expect, it } from 'vitest';
import { axisTicks, fillWeeks, type PaymentWeek } from './weeks';

const week = (week_start: string, gross_cents: number): PaymentWeek => ({
  week_start,
  bookings: 1,
  gross_cents,
  refunded_cents: 0,
  paid_out_cents: 0,
  commission_cents: 0,
});

describe('fillWeeks', () => {
  it('ergänzt Wochen ohne Bewegung mit Nullen', () => {
    const weeks = fillWeeks({ from: '2026-11-18', to: '2026-12-08' }, [
      week('2026-11-16', 5000),
      week('2026-12-07', 900),
    ]);
    expect(weeks.map((entry) => [entry.week_start, entry.gross_cents])).toEqual([
      ['2026-11-16', 5000],
      ['2026-11-23', 0],
      ['2026-11-30', 0],
      ['2026-12-07', 900],
    ]);
  });

  it('beginnt am Montag, auch wenn der Zeitraum an einem Sonntag oder Montag anfängt', () => {
    expect(fillWeeks({ from: '2026-12-06', to: '2026-12-06' }, [])[0]?.week_start).toBe(
      '2026-11-30',
    );
    expect(fillWeeks({ from: '2026-12-07', to: '2026-12-07' }, [])[0]?.week_start).toBe(
      '2026-12-07',
    );
  });

  it('kommt über die Zeitumstellung und den Jahreswechsel', () => {
    const weeks = fillWeeks({ from: '2026-10-19', to: '2027-01-04' }, []);
    expect(weeks).toHaveLength(12);
    expect(weeks.at(-1)?.week_start).toBe('2027-01-04');
  });
});

describe('axisTicks', () => {
  it('endet auf einem runden Wert über dem Höchstwert', () => {
    expect(axisTicks(44800, 100)).toEqual([0, 20000, 40000, 60000]);
    expect(axisTicks(11)).toEqual([0, 5, 10, 15]);
    expect(axisTicks(8)).toEqual([0, 2, 4, 6, 8]);
  });

  it('teilt kleine Werte nicht in Bruchteile', () => {
    expect(axisTicks(3)).toEqual([0, 1, 2, 3]);
    expect(axisTicks(0)).toEqual([0, 1]);
    expect(axisTicks(250, 100)).toEqual([0, 100, 200, 300]);
  });
});
