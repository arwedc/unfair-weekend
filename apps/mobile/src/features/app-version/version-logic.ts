/** Reine Logik zu App-Version und Updates ohne Store, damit sie sich testen lässt. */

function parts(version: string): [number, number, number] | null {
  const match = /^(\d+)\.(\d+)\.(\d+)$/.exec(version.trim());
  return match ? [Number(match[1]), Number(match[2]), Number(match[3])] : null;
}

/**
 * Ist diese Version zu alt für den Server (`settings.min_app_version`)?
 * Im Zweifel nein: Fehlt ein Wert oder ist er unlesbar, soll niemand ausgesperrt sein.
 */
export function isTooOld(version: string | null, minimum: string | null | undefined): boolean {
  const own = version ? parts(version) : null;
  const min = minimum ? parts(minimum) : null;
  if (!own || !min) return false;
  for (const index of [0, 1, 2] as const) {
    if (own[index] !== min[index]) return own[index] < min[index];
  }
  return false;
}

/** So lange muss die App im Hintergrund gewesen sein, bevor sie sich beim Öffnen erneuern darf. */
export const APPLY_AFTER_MS = 15 * 60_000;
/** So oft wird höchstens nach einem Update gefragt. */
export const CHECK_EVERY_MS = 10 * 60_000;

/** Seiten, auf denen ein Neustart stört: Code vorzeigen und bezahlen. */
function isBusy(pathname: string): boolean {
  return pathname.startsWith('/code/') || pathname.startsWith('/bezahlen/');
}

/** Was tun, wenn die App wieder in den Vordergrund kommt? */
export function onReturn(state: {
  /** Ein Update liegt fertig auf dem Gerät. */
  ready: boolean;
  awayMs: number;
  sinceCheckMs: number;
  pathname: string;
}): 'apply' | 'check' | 'nothing' {
  if (state.ready) {
    return state.awayMs >= APPLY_AFTER_MS && !isBusy(state.pathname) ? 'apply' : 'nothing';
  }
  return state.sinceCheckMs >= CHECK_EVERY_MS ? 'check' : 'nothing';
}
