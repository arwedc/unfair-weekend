import { readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { config } from '@/proxy';
import { isProtectedPath, PROTECTED_PREFIXES } from './protected-paths';

const appDir = fileURLToPath(new URL('../app/', import.meta.url));

/** Alle Bereiche unter (portal) und (admin), z. B. `/angebote`. */
const areas = ['(portal)', '(admin)'].flatMap((group) =>
  readdirSync(`${appDir}${group}`, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => `/${entry.name}`),
);

describe('geschützte Bereiche', () => {
  it('findet die Seitenordner', () => {
    expect(areas).toContain('/angebote');
    expect(areas).toContain('/admin');
  });

  it.each(areas)('%s braucht eine Anmeldung und frischt die Sitzung auf', (area) => {
    expect(isProtectedPath(area)).toBe(true);
    expect(isProtectedPath(`${area}/neu`)).toBe(true);
    expect(config.matcher).toContain(`${area}/:path*`);
  });

  it('jeder Eintrag der Liste steht auch im matcher', () => {
    for (const prefix of PROTECTED_PREFIXES) {
      const covered = config.matcher.some(
        (entry) => entry === prefix || entry === `${prefix}/:path*`,
      );
      expect(covered, prefix).toBe(true);
    }
  });

  it('Die Seite für Unternehmen und Login leiten Angemeldete weiter, laufen also auch durch den Proxy', () => {
    expect(config.matcher).toContain('/partner');
    expect(config.matcher).toContain('/login');
  });

  it('öffentliche Seiten bleiben frei', () => {
    for (const path of [
      '/',
      '/platz/7',
      '/partner',
      '/login',
      '/partner-werden',
      '/passwort-vergessen',
      '/profilbild',
    ]) {
      expect(isProtectedPath(path), path).toBe(false);
    }
  });
});
