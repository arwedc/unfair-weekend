const SECOND = 1000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

export interface Remaining {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
}

/** Restzeit in Tage, Stunden, Minuten und Sekunden. Nach dem Start steht alles auf null. */
export function splitRemaining(ms: number): Remaining {
  const rest = Math.max(0, ms);
  return {
    days: Math.floor(rest / DAY),
    hours: Math.floor((rest % DAY) / HOUR),
    minutes: Math.floor((rest % HOUR) / MINUTE),
    seconds: Math.floor((rest % MINUTE) / SECOND),
  };
}

/** Der Rollladen ist nie ganz zu: Unten schauen immer schon die Schuhe hervor. */
const CLOSED = 0.09;
/** Bis zum Start bleibt oben ein Rest zu. */
const NEARLY_OPEN = 0.9;
/** So viele Tage vor dem Start fängt er an, sich zu heben. */
const RISES_FOR_DAYS = 100;

/**
 * Wie weit der Rollladen von allein offen steht, von 0 (zu) bis 1 (offen). Er geht jeden Tag ein
 * Stück höher, zum Start hin schneller. Ohne Datum bleibt er unten, danach ist er ganz offen.
 */
export function shutterRest(remainingMs: number | null): number {
  if (remainingMs === null) return CLOSED;
  if (remainingMs <= 0) return 1;
  const passed = Math.max(0, 1 - remainingMs / (RISES_FOR_DAYS * DAY));
  return CLOSED + (NEARLY_OPEN - CLOSED) * passed ** 2;
}

/**
 * Angezeigte Restzeit, während jemand am Rollladen zieht: Beim Hochziehen läuft die Zeit vor, ganz
 * oben ist Start.
 */
export function pulledRemaining(remainingMs: number, rest: number, open: number): number {
  if (rest >= 1 || open <= rest) return remainingMs;
  const progress = Math.min(1, (open - rest) / (1 - rest));
  return remainingMs * (1 - progress);
}
