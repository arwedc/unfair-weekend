import { beforeEach, describe, expect, it, vi } from 'vitest';

import { clearOfflineCodes, loadOfflineCodes, saveOfflineCodes } from './offline-codes';
import type { Voucher } from './voucher-logic';

const memory = vi.hoisted(() => new Map<string, string>());

vi.mock('@/lib/secure-session-storage', () => {
  // Wie der echte Speicher: Schreiben (verschlüsseln, zwei Speicher) dauert länger als Löschen.
  const later = (ms = 1) => new Promise((resolve) => setTimeout(resolve, ms));
  return {
    secureStorage: {
      getItem: async (key: string) => {
        await later();
        return memory.get(key) ?? null;
      },
      setItem: async (key: string, value: string) => {
        if (value.includes('SPEICHER_VOLL')) throw new Error('SQLITE_FULL');
        await later(20);
        memory.set(key, value);
      },
      removeItem: async (key: string) => {
        await later();
        memory.delete(key);
      },
    },
  };
});

const voucher = (overrides: Partial<Voucher> = {}) =>
  ({
    id: 'v1',
    status: 'aktiv',
    token: 't1',
    short_code: 'K7Q-4MX',
    starts_at: '2020-01-01T10:00:00Z',
    ends_at: '2999-01-01T10:00:00Z',
    ...overrides,
  }) as Voucher;

beforeEach(() => memory.clear());

describe('Codes auf dem Gerät', () => {
  it('liefert gespeicherte Codes wieder aus', async () => {
    await saveOfflineCodes('u1', [voucher()], 1000);
    expect(await loadOfflineCodes('u1')).toEqual({ savedAt: 1000, vouchers: [voucher()] });
    expect(await loadOfflineCodes('u2')).toBeNull();
  });

  it('entfernt den Eintrag, sobald es keinen aktiven Code mehr gibt', async () => {
    await saveOfflineCodes('u1', [voucher()], 1000);
    await saveOfflineCodes('u1', [voucher({ status: 'eingeloest' })], 2000);
    expect(memory.size).toBe(0);
  });

  it('lässt nach dem Abmelden nichts zurück, auch wenn gerade noch gespeichert wird', async () => {
    const saving = saveOfflineCodes('u1', [voucher()], 1000);
    const clearing = clearOfflineCodes();
    await Promise.all([saving, clearing]);
    expect(memory.size).toBe(0);
  });

  it('arbeitet nach einem Fehler weiter', async () => {
    await expect(
      saveOfflineCodes('u1', [voucher({ offer_title: 'SPEICHER_VOLL' })], 1000),
    ).rejects.toThrow('SQLITE_FULL');
    await saveOfflineCodes('u1', [voucher()], 2000);
    expect((await loadOfflineCodes('u1'))?.savedAt).toBe(2000);
  });
});
