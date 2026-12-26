/** Schnittstelle von Turnstile, soweit sie hier gebraucht wird. */
export interface TurnstileApi {
  render(element: HTMLElement, options: Record<string, unknown>): string | undefined;
  reset(id: string): void;
  remove(id: string): void;
}

declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

const SCRIPT_URL = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
let loading: Promise<TurnstileApi> | undefined;

/** Lädt das Skript von Cloudflare einmal, und nur auf Seiten mit einem Formular dafür. */
export function loadTurnstile(): Promise<TurnstileApi> {
  loading ??= new Promise<TurnstileApi>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = SCRIPT_URL;
    script.async = true;
    script.onload = () =>
      window.turnstile ? resolve(window.turnstile) : reject(new Error('Turnstile fehlt'));
    script.onerror = () => reject(new Error('Turnstile nicht geladen'));
    document.head.append(script);
  }).catch((error: unknown) => {
    // Beim nächsten Formular noch einmal versuchen
    loading = undefined;
    throw error;
  });
  return loading;
}
