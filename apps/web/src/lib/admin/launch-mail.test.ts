import { describe, expect, it } from 'vitest';
import { launchMailState, readMailLimit } from './launch-mail';

const LAUNCH = '2027-02-06T09:00:00Z';
const ready = {
  emailsEnabled: true,
  launchAt: LAUNCH,
  hasStores: true,
  confirmed: 200,
  missing: 200,
  now: new Date(LAUNCH),
};

describe('launchMailState', () => {
  it('lässt sich genau ab dem Start verschicken', () => {
    expect(launchMailState(ready)).toBe('ready');
    expect(launchMailState({ ...ready, now: new Date('2027-02-06T08:59:59Z') })).toBe('tooEarly');
  });

  it('nennt zuerst, was grundsätzlich fehlt', () => {
    expect(launchMailState({ ...ready, emailsEnabled: false, launchAt: null })).toBe('off');
    expect(launchMailState({ ...ready, launchAt: null, confirmed: 0 })).toBe('noDate');
    expect(launchMailState({ ...ready, hasStores: false, missing: 0 })).toBe('noStores');
  });

  it('unterscheidet „noch niemand bestätigt“ von „alle haben sie“', () => {
    expect(launchMailState({ ...ready, confirmed: 0, missing: 0 })).toBe('nobody');
    expect(launchMailState({ ...ready, missing: 0 })).toBe('finished');
  });

  it('macht nach einer Portion weiter', () => {
    expect(launchMailState({ ...ready, missing: 120 })).toBe('ready');
  });
});

describe('readMailLimit', () => {
  it('versteht leer als alle', () => {
    expect(readMailLimit('')).toBeNull();
    expect(readMailLimit('  ')).toBeNull();
  });

  it('nimmt nur ganze Zahlen ab 1', () => {
    expect(readMailLimit(' 80 ')).toBe(80);
    for (const wrong of ['0', '-5', '1.5', '1e3', 'alle', '99999999']) {
      expect(readMailLimit(wrong)).toBeUndefined();
    }
  });
});
