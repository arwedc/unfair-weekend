import { describe, expect, it } from 'vitest';
import { BLOCK_DAYS, DEFAULT_BLOCK_DAYS, readBlockDays, REASON_MAX, reasonProblem } from './action';

describe('readBlockDays', () => {
  it('nimmt jede Dauer aus der Auswahl', () => {
    for (const days of BLOCK_DAYS) expect(readBlockDays(String(days))).toBe(days);
    expect(BLOCK_DAYS).toContain(DEFAULT_BLOCK_DAYS);
  });

  it('lehnt alles andere ab', () => {
    for (const value of [null, '', '0', '8', '-7', '30.0', '1e1', ' 30']) {
      expect(readBlockDays(value)).toBeNull();
    }
  });
});

describe('reasonProblem', () => {
  it('verlangt einen Grund nur, wo er Pflicht ist', () => {
    expect(reasonProblem('', true)).toBe('length');
    expect(reasonProblem('', false)).toBeNull();
    expect(reasonProblem('Spam', true)).toBeNull();
  });

  it('begrenzt die Länge', () => {
    const long = 'x'.repeat(REASON_MAX + 1);
    expect(reasonProblem(long, true)).toBe('length');
    expect(reasonProblem(long, false)).toBe('tooLong');
  });
});
