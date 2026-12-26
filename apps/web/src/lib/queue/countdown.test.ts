import { describe, expect, it } from 'vitest';
import { pulledRemaining, shutterRest, splitRemaining } from './countdown';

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

describe('shutterRest', () => {
  it('ist ohne Datum und lange vorher fast zu', () => {
    expect(shutterRest(null)).toBe(shutterRest(400 * DAY));
    expect(shutterRest(null)).toBeGreaterThan(0);
  });

  it('geht jeden Tag ein Stück weiter auf und ist erst zum Start ganz offen', () => {
    let before = 0;
    for (let days = 100; days > 0; days--) {
      const open = shutterRest(days * DAY);
      expect(open).toBeGreaterThan(before);
      expect(open).toBeLessThan(0.95);
      before = open;
    }
    expect(shutterRest(0)).toBe(1);
  });
});

describe('pulledRemaining', () => {
  it('spult beim Hochziehen bis zum Start vor', () => {
    expect(pulledRemaining(10 * DAY, 0.2, 0.2)).toBe(10 * DAY);
    expect(pulledRemaining(10 * DAY, 0.2, 0.6)).toBeCloseTo(5 * DAY);
    expect(pulledRemaining(10 * DAY, 0.2, 1)).toBe(0);
  });

  it('läuft beim Herunterdrücken nicht zurück', () => {
    expect(pulledRemaining(10 * DAY, 0.2, 0.05)).toBe(10 * DAY);
    expect(pulledRemaining(0, 1, 1)).toBe(0);
  });
});
