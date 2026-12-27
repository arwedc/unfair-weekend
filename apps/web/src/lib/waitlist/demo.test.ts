import { describe, expect, it } from 'vitest';
import { demoLaunch } from './demo';

const NOW = Date.parse('2027-01-10T12:00:00Z');
const hoursAhead = (...args: [days?: string, seconds?: string]) => {
  const launch = demoLaunch(NOW, ...args);
  return launch && (Date.parse(launch) - NOW) / 3_600_000;
};

describe('demoLaunch', () => {
  it('rechnet die Tage aus der Adresse in ein Startdatum um', () => {
    expect(hoursAhead('3')).toBeGreaterThan(48);
    expect(hoursAhead('0')).toBeLessThan(0);
    expect(hoursAhead('offen')).toBeNull();
  });

  it('öffnet mit `start` nach so vielen Sekunden', () => {
    expect(hoursAhead(undefined, '36')).toBeCloseTo(0.01);
  });
});
