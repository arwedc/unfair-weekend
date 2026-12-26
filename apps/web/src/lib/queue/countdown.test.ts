import { describe, expect, it } from 'vitest';
import { splitRemaining } from './countdown';

const HOUR = 3_600_000;
const DAY = 24 * HOUR;

describe('splitRemaining', () => {
  it('teilt die Restzeit auf', () => {
    expect(splitRemaining(3 * DAY + 4 * HOUR + 5 * 60_000 + 6_999)).toEqual({
      days: 3,
      hours: 4,
      minutes: 5,
      seconds: 6,
    });
  });

  it('bleibt nach dem Start auf null', () => {
    expect(splitRemaining(-5000)).toEqual({ days: 0, hours: 0, minutes: 0, seconds: 0 });
  });
});
