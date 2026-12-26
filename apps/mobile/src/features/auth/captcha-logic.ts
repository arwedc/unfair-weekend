/** Ablauf des Bot-Schutzes ohne React, siehe `captcha.ts`. */

/** Gegenstück auf der Website: `apps/web/src/app/sicherheitspruefung/app-captcha.tsx`. */
type CaptchaMessage =
  | { type: 'token'; token: string }
  /** Cloudflare zweifelt, der Nutzer muss ein Kästchen antippen. */
  | { type: 'interaktion' }
  | { type: 'fehler' };

export type CaptchaResult = { token: string } | 'fehler' | 'abbruch';

/** Eine laufende Prüfung. `visible`: Der Nutzer muss etwas antippen. */
export interface CaptchaRun {
  id: number;
  visible: boolean;
}

/** Länger braucht die Prüfung ohne Zutun nur, wenn das Netz hängt. */
export const CAPTCHA_TIMEOUT_MS = 20_000;

/** Liest eine Nachricht der Seite. Alles Unbekannte zählt nicht. */
export function parseCaptchaMessage(data: string): CaptchaMessage | null {
  let value: unknown;
  try {
    value = JSON.parse(data);
  } catch {
    return null;
  }
  if (typeof value !== 'object' || value === null || !('type' in value)) return null;
  if (value.type === 'interaktion' || value.type === 'fehler') return { type: value.type };
  if (value.type === 'token' && 'token' in value && typeof value.token === 'string') {
    return value.token ? { type: 'token', token: value.token } : null;
  }
  return null;
}

/**
 * Führt eine Prüfung nach der anderen aus. Jede bekommt eine neue Nummer und damit eine neue
 * Seite, weil ein Ergebnis nur einmal gilt. `onChange` meldet, was gerade zu zeigen ist.
 */
export function createCaptchaRunner(onChange: (run: CaptchaRun | null) => void) {
  let id = 0;
  let resolve: ((result: CaptchaResult) => void) | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;

  const end = (result: CaptchaResult) => {
    if (!resolve) return;
    clearTimeout(timer);
    const finish = resolve;
    resolve = null;
    onChange(null);
    finish(result);
  };

  return {
    start: (): Promise<CaptchaResult> => {
      end('abbruch');
      id += 1;
      onChange({ id, visible: false });
      timer = setTimeout(() => end('fehler'), CAPTCHA_TIMEOUT_MS);
      return new Promise((done) => {
        resolve = done;
      });
    },
    receive: (data: string): void => {
      const message = parseCaptchaMessage(data);
      if (!message || !resolve) return;
      if (message.type === 'token') end({ token: message.token });
      else if (message.type === 'fehler') end('fehler');
      else {
        // Ab jetzt wartet die Prüfung auf den Nutzer, der darf sich Zeit lassen.
        clearTimeout(timer);
        onChange({ id, visible: true });
      }
    },
    fail: (): void => end('fehler'),
    cancel: (): void => end('abbruch'),
  };
}
