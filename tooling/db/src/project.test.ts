import { createHash } from 'node:crypto';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  assertDevProject,
  assertSameProject,
  describePushTarget,
  isDevProject,
  projectRef,
} from './project';

// Erfundene Referenzen
const DEV = 'abcdefghijklmnopqrst';
const LIVE = 'zyxwvutsrqponmlkjihg';
const checksum = createHash('sha256').update(DEV).digest('hex');

const pooler = (ref: string, password = 'geheim') =>
  `postgresql://postgres.${ref}:${password}@aws-0-eu-central-1.pooler.supabase.com:5432/postgres`;
const direct = (ref: string, password = 'geheim') =>
  `postgresql://postgres:${password}@db.${ref}.supabase.co:5432/postgres`;

afterEach(() => vi.unstubAllEnvs());

describe('projectRef', () => {
  it('liest die Referenz aus API-, Pooler- und direkter URL', () => {
    expect(projectRef(`https://${DEV}.supabase.co`)).toBe(DEV);
    expect(projectRef(` https://${DEV}.supabase.co/ `)).toBe(DEV);
    expect(projectRef(pooler(DEV))).toBe(DEV);
    expect(projectRef(direct(DEV))).toBe(DEV);
  });

  it('kommt mit Sonderzeichen im Passwort zurecht', () => {
    for (const password of ['a@b', 'a:b/c?d#e', '%zz', `x@db.${LIVE}.supabase.co`]) {
      expect(projectRef(pooler(DEV, password))).toBe(DEV);
      expect(projectRef(direct(DEV, password))).toBe(DEV);
    }
  });

  it('erkennt sonst nichts', () => {
    for (const url of [
      '',
      'http://127.0.0.1:54321',
      'postgresql://postgres:postgres@127.0.0.1:5432/postgres',
      `https://${DEV}.supabase.co.example.com`,
      `https://example.com/${DEV}.supabase.co`,
      'https://zu-kurz.supabase.co',
    ]) {
      expect(projectRef(url)).toBeNull();
    }
  });
});

describe('Testdaten nur im Dev-Projekt', () => {
  it('erkennt das Dev-Projekt an der Prüfsumme', () => {
    expect(isDevProject(DEV, checksum)).toBe(true);
    expect(isDevProject(LIVE, checksum)).toBe(false);
    expect(isDevProject(null, checksum)).toBe(false);
  });

  it('bricht bei jedem anderen Projekt ab, ohne Werte zu verraten', () => {
    vi.stubEnv('SUPABASE_URL', `https://${LIVE}.supabase.co`);
    vi.stubEnv('SUPABASE_DB_URL', pooler(LIVE));
    const run = () => assertDevProject('SUPABASE_URL', 'SUPABASE_DB_URL');
    expect(run).toThrow('Nicht das Dev-Projekt: SUPABASE_URL, SUPABASE_DB_URL.');
    expect(run).not.toThrow(LIVE);
    expect(run).not.toThrow('geheim');
  });
});

describe('assertSameProject', () => {
  it('verlangt URL und Datenbank desselben Projekts', () => {
    vi.stubEnv('SUPABASE_URL', `https://${LIVE}.supabase.co`);
    vi.stubEnv('SUPABASE_DB_URL', pooler(LIVE));
    expect(assertSameProject).not.toThrow();
    vi.stubEnv('SUPABASE_DB_URL', pooler(DEV));
    expect(assertSameProject).toThrow('nicht zum selben Projekt');
    vi.stubEnv('SUPABASE_URL', 'http://127.0.0.1:54321');
    vi.stubEnv('SUPABASE_DB_URL', 'postgresql://postgres:postgres@127.0.0.1:5432/postgres');
    expect(assertSameProject).toThrow('nicht zum selben Projekt');
  });
});

describe('describePushTarget', () => {
  it('lässt den Push nur zu, wenn die CLI mit dem geprüften Projekt verknüpft ist', () => {
    expect(describePushTarget(DEV, DEV, checksum)).toBe('Ziel: Dev-Projekt.');
    expect(describePushTarget(DEV, null, checksum)).toBe('Ziel: Dev-Projekt.');
    expect(() => describePushTarget(DEV, LIVE, checksum)).toThrow('nicht mit dem Dev-Projekt');
  });

  it('warnt bei jedem anderen Projekt', () => {
    expect(describePushTarget(LIVE, DEV, checksum)).toContain('NICHT das Dev-Projekt');
    expect(describePushTarget(null, null, checksum)).toContain('NICHT das Dev-Projekt');
  });
});
