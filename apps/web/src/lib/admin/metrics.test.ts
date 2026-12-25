import { describe, expect, it } from 'vitest';
import { formatCount, formatRate, metricRange } from './metrics';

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
