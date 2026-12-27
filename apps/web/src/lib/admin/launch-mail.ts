/** Was gerade für die Mail zum Start gilt. Nur bei `ready` lässt sie sich verschicken. */
export type LaunchMailState =
  'off' | 'noDate' | 'noStores' | 'tooEarly' | 'nobody' | 'finished' | 'ready';

/**
 * Dieselben Bedingungen wie in `send_launch_mails()`, damit der Knopf nicht ins Leere führt. Dazu
 * kommen die Links zur App: Ohne sie steht hinter dem Knopf in der Mail noch die Warteliste.
 */
export function launchMailState({
  emailsEnabled,
  launchAt,
  hasStores,
  confirmed,
  missing,
  now,
}: {
  emailsEnabled: boolean;
  launchAt: string | null;
  /** Sind Links zur App eingetragen? */
  hasStores: boolean;
  /** Bestätigte Adressen. */
  confirmed: number;
  /** Davon ohne Mail zum Start, weder verschickt noch vorgemerkt. */
  missing: number;
  now: Date;
}): LaunchMailState {
  if (!emailsEnabled) return 'off';
  if (!launchAt) return 'noDate';
  if (!hasStores) return 'noStores';
  if (new Date(launchAt) > now) return 'tooEarly';
  if (confirmed === 0) return 'nobody';
  return missing === 0 ? 'finished' : 'ready';
}

/** Liest „höchstens so viele Mails“. Leer heißt alle (`null`), `undefined` ist keine gültige Zahl. */
export function readMailLimit(value: string): number | null | undefined {
  const text = value.trim();
  if (text === '') return null;
  return /^[1-9]\d{0,6}$/.test(text) ? Number(text) : undefined;
}
