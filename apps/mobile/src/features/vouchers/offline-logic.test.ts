import { describe, expect, it } from 'vitest';

import { packOfflineCodes, unpackOfflineCodes } from './offline-logic';
import type { Voucher } from './voucher-logic';

const NOW = '2026-11-11T11:00:00Z';
const SAVED_AT = Date.parse('2026-11-11T08:00:00Z');

function voucher(overrides: Partial<Voucher> = {}): Voucher {
  return {
    id: 'v1',
    status: 'aktiv',
    seats: 2,
    token: 'geheimer-token',
    short_code: 'K7Q-4MX',
    offer_id: 'o1',
    offer_title: 'Pasta-Kurs',
    offer_type: 'einzeltermin',
    offer_status: 'aktiv',
    starts_at: '2026-11-11T17:00:00Z',
    ends_at: '2026-11-11T20:00:00Z',
    ...overrides,
  } as Voucher;
}

const pack = (vouchers: Voucher[], userId = 'u1') => packOfflineCodes(userId, vouchers, SAVED_AT);

describe('packOfflineCodes', () => {
  it('speichert nur aktive Codes', () => {
    const packed = pack([voucher(), voucher({ id: 'v2', status: 'eingeloest' })]);
    expect(packed).not.toContain('v2');
    expect(unpackOfflineCodes(packed, 'u1', NOW)?.vouchers.map((entry) => entry.id)).toEqual([
      'v1',
    ]);
  });

  it('speichert nichts, wenn es keinen aktiven Code gibt', () => {
    expect(pack([])).toBeNull();
    expect(pack([voucher({ status: 'storniert' })])).toBeNull();
  });
});

describe('unpackOfflineCodes', () => {
  it('liefert die Codes mit dem Zeitpunkt des Speicherns', () => {
    expect(unpackOfflineCodes(pack([voucher()]), 'u1', NOW)).toEqual({
      savedAt: SAVED_AT,
      vouchers: [voucher()],
    });
  });

  it('zeigt nie die Codes eines anderen Kontos', () => {
    expect(unpackOfflineCodes(pack([voucher()]), 'u2', NOW)).toBeNull();
  });

  it('lässt Codes weg, deren Angebot vorbei ist', () => {
    const packed = pack([
      voucher(),
      voucher({ id: 'alt', ends_at: '2026-11-11T10:59:00Z' }),
      voucher({ id: 'ohne-datum', ends_at: 'unbekannt' }),
    ]);
    expect(unpackOfflineCodes(packed, 'u1', NOW)?.vouchers.map((entry) => entry.id)).toEqual([
      'v1',
    ]);
    expect(unpackOfflineCodes(packed, 'u1', '2026-11-11T20:00:00Z')).toBeNull();
  });

  it('verwirft leere, beschädigte und fremde Inhalte', () => {
    const good = JSON.parse(pack([voucher()]) ?? '') as Record<string, unknown>;
    const read = (value: unknown) => unpackOfflineCodes(JSON.stringify(value), 'u1', NOW);
    expect(unpackOfflineCodes(null, 'u1', NOW)).toBeNull();
    expect(unpackOfflineCodes('\u0000kaputt', 'u1', NOW)).toBeNull();
    expect(read(null)).toBeNull();
    expect(read([])).toBeNull();
    expect(read({ ...good, version: 99 })).toBeNull();
    expect(read({ ...good, savedAt: 'gestern' })).toBeNull();
    expect(read({ ...good, vouchers: 'keine' })).toBeNull();
    expect(read({ ...good, vouchers: [null, { id: 'v1' }] })).toBeNull();
  });
});
