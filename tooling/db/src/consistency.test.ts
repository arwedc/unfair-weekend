/**
 * Prüft ohne Datenbank, dass Migrationen und @repo/shared zusammenpassen.
 * Läuft in `pnpm test` und damit auch in der CI.
 */
import { RPC_ERROR_CODES, WAITLIST_CONFIRM_DAYS } from '@repo/shared';
import { describe, expect, it } from 'vitest';
import { CITIES } from '../../../apps/mobile/src/features/offers/cities';
import { readMigrationFiles } from './migrations';

describe('Fehlercodes', () => {
  it('jeder Code aus den Migrationen steht in packages/shared und umgekehrt', async () => {
    const sql = (await readMigrationFiles()).map((file) => file.sql).join('\n');
    const fromSql = new Set(
      [...sql.matchAll(/raise_error\(\s*'([A-Z_]+)'/g)].map((match) => match[1]),
    );
    expect([...fromSql].sort()).toEqual([...RPC_ERROR_CODES].sort());
  });
});

describe('Städte', () => {
  it('private.cities kennt alle gestarteten Städte der App, an derselben Stelle', async () => {
    const sql = (await readMigrationFiles()).map((file) => file.sql).join('\n');
    const rows = [...sql.matchAll(/insert into private\.cities [^;]+;/g)].flatMap(([insert]) => [
      ...insert.matchAll(/\('(\w+)', '([^']+)', ([\d.]+), ([\d.]+)\)/g),
    ]);
    const inDatabase = rows.map(([, id, name, lat, lng]) => ({
      id,
      name,
      center: { lat: Number(lat), lng: Number(lng) },
    }));
    const inApp = CITIES.filter((city) => city.launched).map(({ id, name, center }) => ({
      id,
      name,
      center,
    }));
    expect(inDatabase).toEqual(inApp);
  });
});

describe('Warteliste', () => {
  it('Plätze ohne Bestätigung verfallen nach WAITLIST_CONFIRM_DAYS', async () => {
    const cleanups = (await readMigrationFiles()).filter(({ sql }) =>
      sql.includes('function private.run_cleanup()'),
    );
    const deadline =
      /o\.kind = 'warteliste_bestaetigung'\s*\) < now\(\) - interval '(\d+) days'/.exec(
        cleanups.at(-1)!.sql,
      );
    expect(Number(deadline?.[1])).toBe(WAITLIST_CONFIRM_DAYS);
  });
});
