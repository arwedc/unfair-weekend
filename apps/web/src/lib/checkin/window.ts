import type { Tables } from '@repo/shared';

const HOUR_MS = 3_600_000;

/** Zeitfenster eines Angebots an der Tür, in Millisekunden wie `Date.now()`. */
export interface CheckinWindow {
  redeemFrom: number;
  redeemUntil: number;
  /** „Nicht erschienen“ gibt es nur bei Einzelterminen, sonst `null`. */
  noShowFrom: number | null;
  noShowUntil: number | null;
}

/**
 * Wann sich Codes einlösen und Gäste als nicht erschienen markieren lassen. Gleiche Regeln wie in
 * `redeem_voucher` (Einzeltermin ab 1 Std. vor Beginn), `mark_no_show` und `undo_no_show` (bis
 * 48 Std. nach dem Ende). Nur damit die Liste passende Knöpfe zeigt, entscheiden tut der Server.
 */
export function checkinWindow(
  offer: Pick<Tables<'offers'>, 'type' | 'starts_at' | 'ends_at'>,
): CheckinWindow {
  const start = Date.parse(offer.starts_at);
  const end = Date.parse(offer.ends_at);
  if (offer.type === 'zeitraum') {
    return { redeemFrom: start, redeemUntil: end, noShowFrom: null, noShowUntil: null };
  }
  return {
    redeemFrom: start - HOUR_MS,
    redeemUntil: end,
    noShowFrom: start,
    noShowUntil: end + 48 * HOUR_MS,
  };
}

export type CheckinPhase = 'zu_frueh' | 'offen' | 'vorbei';

export function redeemPhase(window: CheckinWindow, now: number): CheckinPhase {
  if (now < window.redeemFrom) return 'zu_frueh';
  return now > window.redeemUntil ? 'vorbei' : 'offen';
}

export function canMarkNoShow({ noShowFrom, noShowUntil }: CheckinWindow, now: number): boolean {
  return noShowFrom !== null && noShowUntil !== null && now >= noShowFrom && now <= noShowUntil;
}

/** Zurücknehmen geht genauso lange, auch wenn das Angebot inzwischen abgesagt ist. */
export function canUndoNoShow({ noShowUntil }: CheckinWindow, now: number): boolean {
  return noShowUntil !== null && now <= noShowUntil;
}
