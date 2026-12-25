import { describe, expect, it } from 'vitest';
import { axisTicks, fillWeeks, mondayOf } from './weeks';

const EMPTY = { bookings: 0 };

describe('mondayOf', () => {
  it('ordnet den Sonntag der alten Woche zu', () => {
    expect(mondayOf('2026-12-27')).toBe('2026-12-21');
    expect(mondayOf('2026-12-28')).toBe('2026-12-28');
  });
});

describe('fillWeeks', () => {
  it('ergänzt Wochen ohne Bewegung mit Nullen', () => {
    const weeks = fillWeeks(
      { from: '2026-11-18', to: '2026-12-08' },
      [
        { week_start: '2026-11-16', bookings: 5 },
        { week_start: '2026-12-07', bookings: 9 },
      ],
      EMPTY,
    );
    expect(weeks.map((week) => [week.week_start, week.bookings])).toEqual([
      ['2026-11-16', 5],
      ['2026-11-23', 0],
      ['2026-11-30', 0],
      ['2026-12-07', 9],
    ]);
  });

  it('beginnt am Montag, auch wenn der Zeitraum an einem Sonntag oder Montag anfängt', () => {
    expect(fillWeeks({ from: '2026-12-06', to: '2026-12-06' }, [], EMPTY)[0]?.week_start).toBe(
      '2026-11-30',
    );
    expect(fillWeeks({ from: '2026-12-07', to: '2026-12-07' }, [], EMPTY)[0]?.week_start).toBe(
      '2026-12-07',
    );
  });

  it('kommt über die Zeitumstellung und den Jahreswechsel', () => {
    const weeks = fillWeeks({ from: '2026-10-19', to: '2027-01-04' }, [], EMPTY);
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
