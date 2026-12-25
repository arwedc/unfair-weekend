/**
 * Schutz vor dem falschen Projekt.
 *
 * Für das Live-Projekt stehen andere Werte in denselben Variablen, ein Skript
 * merkt davon sonst nichts. Alles, was mit Testdaten arbeitet, prüft deshalb
 * zuerst, ob es wirklich das Dev-Projekt vor sich hat, und bricht sonst ab.
 *
 * Erkannt wird das Dev-Projekt an einer Prüfsumme seiner Projekt-Referenz. Die
 * Referenz selbst gehört nicht ins öffentliche Repo und lässt sich aus der
 * Prüfsumme nicht zurückrechnen.
 *
 * Neues Dev-Projekt? Dann DEV_PROJECT ersetzen (nie durch das Live-Projekt):
 *   node -p "require('node:crypto').createHash('sha256').update('<ref>').digest('hex')"
 */
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { repoRoot, requireEnv } from './env';

const DEV_PROJECT = 'a29e4d86b9d17112d6f03032617727fab9d570b799e66f9338e606420d32177d';

// Reguläre Ausdrücke statt `new URL`: Das Passwort in der Datenbank-URL darf Sonderzeichen enthalten.
const REF_PATTERNS = [
  /^https:\/\/([a-z0-9]{20})\.supabase\.co(?:\/|$)/, // API
  /^postgres(?:ql)?:\/\/[^:@/]+\.([a-z0-9]{20}):/, // Pooler: Benutzer postgres.<ref>
  /^postgres(?:ql)?:\/\/.*@db\.([a-z0-9]{20})\.supabase\.co(?:[:/]|$)/, // direkte Verbindung
];

/** Projekt-Referenz aus der API-URL oder der Datenbank-URL, `null` bei allem anderen. */
export function projectRef(url: string): string | null {
  for (const pattern of REF_PATTERNS) {
    const ref = pattern.exec(url.trim())?.[1];
    if (ref) return ref;
  }
  return null;
}

export function isDevProject(ref: string | null, devProject = DEV_PROJECT): boolean {
  return ref !== null && createHash('sha256').update(ref).digest('hex') === devProject;
}

/** Bricht ab, wenn eine der Variablen nicht (erkennbar) auf das Dev-Projekt zeigt. */
export function assertDevProject(...names: string[]): void {
  const wrong = names.filter((name) => !isDevProject(projectRef(requireEnv(name))));
  if (wrong.length === 0) return;
  throw new Error(
    `Nicht das Dev-Projekt: ${wrong.join(', ')}. Dieser Befehl arbeitet mit Testdaten ` +
      'und läuft nur im Dev-Projekt (siehe tooling/db/src/project.ts).',
  );
}

/** Bricht ab, wenn die API-URL und die Datenbank zu verschiedenen Projekten gehören. */
export function assertSameProject(): void {
  const api = projectRef(requireEnv('SUPABASE_URL'));
  const database = projectRef(requireEnv('SUPABASE_DB_URL'));
  if (api !== null && api === database) return;
  throw new Error('SUPABASE_URL und SUPABASE_DB_URL gehören nicht zum selben Projekt.');
}

/** Projekt, mit dem die Supabase CLI verknüpft ist (`supabase link`), oder `null`. */
export function linkedRef(): string | null {
  const path = resolve(repoRoot, 'supabase/.temp/project-ref');
  return existsSync(path) ? readFileSync(path, 'utf8').trim() || null : null;
}

/**
 * Für `db:check`, das vor jedem `db push` läuft: Welches Projekt wird geprüft?
 * `db push --remote` richtet sich nicht nach der `.env`, sondern nach
 * `supabase link`. Zeigen beide auf verschiedene Projekte, wäre die Prüfung
 * wertlos und der Push landete woanders, deshalb der Abbruch.
 */
export function describePushTarget(
  ref: string | null,
  linked: string | null,
  devProject = DEV_PROJECT,
): string {
  if (!isDevProject(ref, devProject)) {
    return (
      'Achtung: Das ist NICHT das Dev-Projekt. db push nur mit Bens ausdrücklichem OK ' +
      'und mit genanntem Ziel (--remote=<ref>).'
    );
  }
  if (linked !== null && linked !== ref) {
    throw new Error(
      'Die Supabase CLI ist nicht mit dem Dev-Projekt verknüpft, db push --remote ginge woandershin. ' +
        'Zuerst: pnpm supabase link --project-ref <Referenz des Dev-Projekts>',
    );
  }
  return 'Ziel: Dev-Projekt.';
}
