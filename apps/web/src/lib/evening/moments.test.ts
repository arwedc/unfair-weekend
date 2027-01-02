import { describe, expect, it } from 'vitest';
import { COUCH, DOOR, formatMinute, lightAt, minuteAt, MOMENTS, SPOT, UP } from './moments';

describe('minuteAt', () => {
  it('zeigt an jedem der vier Orte die Zeit des Moments', () => {
    expect(MOMENTS.map(({ x }) => formatMinute(minuteAt(x)))).toEqual([
      '17:42',
      '17:43',
      '18:55',
      '19:00',
    ]);
  });

  it('läuft auf dem Weg nur vorwärts', () => {
    let before = 0;
    for (let x = COUCH; x <= SPOT; x += 3) {
      const minute = minuteAt(x);
      expect(minute).toBeGreaterThanOrEqual(before);
      before = minute;
    }
  });

  it('springt vor der Tür nicht über 18:55 hinaus', () => {
    expect(minuteAt(DOOR - 0.01)).toBeLessThan(18 * 60 + 55);
    expect(minuteAt(SPOT + 100)).toBe(19 * 60);
  });
});

describe('lightAt', () => {
  it('ist zu Hause hell und an der Tür fast Nacht', () => {
    expect(lightAt(UP)).toEqual({ dusk: 0, red: 0, night: 0 });
    expect(lightAt(DOOR).night).toBeGreaterThan(0.95);
    expect(lightAt(SPOT)).toEqual({ dusk: 1, red: 1, night: 1 });
  });

  it('wird erst rot, dann dunkel', () => {
    const early = lightAt(mixed(0.3));
    expect(early.red).toBeGreaterThan(early.night);
    expect(early.night).toBeLessThan(0.1);
  });
});

const mixed = (part: number) => UP + (DOOR - UP) * part;
