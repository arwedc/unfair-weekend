import { describe, expect, it } from 'vitest';
import {
  axisTop,
  fillWeeks,
  formatCount,
  formatRate,
  metricRange,
  mondayOf,
  NO_METRICS,
} from './metrics';

describe('metricRange', () => {
  it('beginnt immer an einem Montag und zählt die laufende Woche mit', () => {
    // Freitag, 25.12.2026
    const now = new Date('2026-12-25T12:00:00Z');
    expect(metricRange(1, now)).toEqual({ p_from: '2026-12-21', p_to: '2026-12-25' });
    expect(metricRange(4, now)).toEqual({ p_from: '2026-11-30', p_to: '2026-12-25' });
  });

  it('nimmt den Berliner Kalendertag', () => {
    // Sonntag, 23:30 UTC ist in Berlin schon Montag.
    const now = new Date('2026-12-20T23:30:00Z');
    expect(metricRange(1, now)).toEqual({ p_from: '2026-12-21', p_to: '2026-12-21' });
  });

  it('verrutscht nicht über die Zeitumstellung', () => {
    expect(metricRange(4, new Date('2026-11-04T12:00:00Z')).p_from).toBe('2026-10-12');
    expect(metricRange(4, new Date('2026-04-08T12:00:00Z')).p_from).toBe('2026-03-16');
  });
});

describe('mondayOf', () => {
  it('ordnet den Sonntag der alten Woche zu', () => {
    expect(mondayOf('2026-12-27')).toBe('2026-12-21');
    expect(mondayOf('2026-12-28')).toBe('2026-12-28');
  });
});

describe('fillWeeks', () => {
  it('ergänzt Wochen ohne Ereignisse', () => {
    const week = { ...NO_METRICS, claims: 5, week_start: '2026-12-14' };
    const weeks = fillWeeks({ range: { from: '2026-12-07', to: '2026-12-25' }, by_week: [week] });
    expect(weeks.map(({ week_start, claims }) => [week_start, claims])).toEqual([
      ['2026-12-07', 0],
      ['2026-12-14', 5],
      ['2026-12-21', 0],
    ]);
  });
});

describe('axisTop', () => {
  it('ist rund, gerade und nie kleiner als der größte Wert', () => {
    const cases = {
      0: 2,
      1: 2,
      2: 2,
      3: 4,
      7: 8,
      9: 10,
      10: 10,
      11: 20,
      41: 60,
      142: 200,
      999: 1000,
    };
    for (const [max, top] of Object.entries(cases)) expect(axisTop(Number(max)), max).toBe(top);
  });
});

describe('formatCount', () => {
  it('trennt Tausender wie in der Sprache üblich', () => {
    expect(formatCount(999, 'de')).toBe('999');
    expect(formatCount(1234, 'de')).toBe('1.234');
    expect(formatCount(1234, 'en')).toBe('1,234');
  });
});

describe('formatRate', () => {
  it('rundet auf ganze Prozent', () => {
    expect(formatRate(0.949, 'de')).toBe('95 %');
    expect(formatRate(0.949, 'en')).toBe('95%');
    expect(formatRate(0, 'de')).toBe('0 %');
    expect(formatRate(null, 'de')).toBe('–');
  });
});
