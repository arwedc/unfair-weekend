import { describe, expect, it } from 'vitest';
import { canMarkNoShow, canUndoNoShow, checkinWindow, redeemPhase } from './window';

const single = {
  type: 'einzeltermin' as const,
  starts_at: '2026-11-20T17:00:00Z',
  ends_at: '2026-11-20T20:00:00Z',
};
const at = (iso: string) => Date.parse(iso);

describe('checkinWindow', () => {
  it('öffnet einen Einzeltermin eine Stunde vor Beginn bis zum Ende', () => {
    const window = checkinWindow(single);
    expect(redeemPhase(window, at('2026-11-20T15:59:59Z'))).toBe('zu_frueh');
    expect(redeemPhase(window, at('2026-11-20T16:00:00Z'))).toBe('offen');
    expect(redeemPhase(window, at('2026-11-20T20:00:00Z'))).toBe('offen');
    expect(redeemPhase(window, at('2026-11-20T20:00:01Z'))).toBe('vorbei');
  });

  it('öffnet einen Zeitraum erst mit dem Beginn', () => {
    const window = checkinWindow({ ...single, type: 'zeitraum' });
    expect(redeemPhase(window, at('2026-11-20T16:30:00Z'))).toBe('zu_frueh');
    expect(redeemPhase(window, at('2026-11-20T17:00:00Z'))).toBe('offen');
  });

  it('erlaubt „nicht erschienen“ ab Beginn bis 48 Stunden nach dem Ende', () => {
    const window = checkinWindow(single);
    expect(canMarkNoShow(window, at('2026-11-20T16:59:59Z'))).toBe(false);
    expect(canMarkNoShow(window, at('2026-11-20T17:00:00Z'))).toBe(true);
    expect(canMarkNoShow(window, at('2026-11-22T20:00:00Z'))).toBe(true);
    expect(canMarkNoShow(window, at('2026-11-22T20:00:01Z'))).toBe(false);
  });

  it('nimmt „nicht erschienen“ bis 48 Stunden nach dem Ende zurück', () => {
    const window = checkinWindow(single);
    expect(canUndoNoShow(window, at('2026-11-22T20:00:00Z'))).toBe(true);
    expect(canUndoNoShow(window, at('2026-11-22T20:00:01Z'))).toBe(false);
    expect(canUndoNoShow(checkinWindow({ ...single, type: 'zeitraum' }), at(single.ends_at))).toBe(
      false,
    );
  });

  it('kennt „nicht erschienen“ nicht bei Zeiträumen', () => {
    const window = checkinWindow({ ...single, type: 'zeitraum' });
    expect(canMarkNoShow(window, at('2026-11-20T18:00:00Z'))).toBe(false);
  });
});
