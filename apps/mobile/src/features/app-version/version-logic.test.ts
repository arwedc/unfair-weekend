import { describe, expect, it } from 'vitest';

import { APPLY_AFTER_MS, CHECK_EVERY_MS, isTooOld, onReturn } from './version-logic';

describe('isTooOld', () => {
  it.each([
    ['1.2.0', '1.2.1', true],
    ['1.2.9', '1.10.0', true],
    ['0.9.9', '1.0.0', true],
    ['1.2.0', '1.2.0', false],
    ['1.10.0', '1.9.9', false],
    ['2.0.0', '1.9.9', false],
  ])('%s bei Mindestversion %s: %s', (version, minimum, expected) => {
    expect(isTooOld(version, minimum)).toBe(expected);
  });

  it('sperrt niemanden aus, wenn etwas fehlt oder unlesbar ist', () => {
    for (const [version, minimum] of [
      ['1.0.0', null],
      ['1.0.0', undefined],
      ['1.0.0', ''],
      ['1.0.0', 'neu'],
      [null, '9.0.0'],
      ['1.0', '9.0.0'],
    ] as const) {
      expect(isTooOld(version, minimum)).toBe(false);
    }
  });
});

describe('onReturn', () => {
  const state = { ready: false, awayMs: 0, sinceCheckMs: CHECK_EVERY_MS, pathname: '/' };

  it('fragt nach einem Update, aber nicht ständig', () => {
    expect(onReturn(state)).toBe('check');
    expect(onReturn({ ...state, sinceCheckMs: CHECK_EVERY_MS - 1 })).toBe('nothing');
  });

  it('erneuert sich erst nach einer Pause', () => {
    const ready = { ...state, ready: true };
    expect(onReturn({ ...ready, awayMs: APPLY_AFTER_MS })).toBe('apply');
    expect(onReturn({ ...ready, awayMs: APPLY_AFTER_MS - 1 })).toBe('nothing');
  });

  it('nie, während jemand seinen Code zeigt oder bezahlt', () => {
    const ready = { ...state, ready: true, awayMs: APPLY_AFTER_MS };
    expect(onReturn({ ...ready, pathname: '/code/abc' })).toBe('nothing');
    expect(onReturn({ ...ready, pathname: '/bezahlen/abc' })).toBe('nothing');
    expect(onReturn({ ...ready, pathname: '/codes' })).toBe('apply');
  });
});
