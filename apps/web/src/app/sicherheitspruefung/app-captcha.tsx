'use client';

import { useEffect, useRef } from 'react';
import { loadTurnstile } from '@/components/captcha/turnstile-script';
import { TURNSTILE_SITE_KEY } from '@/lib/captcha';

/** Gegenstück in der App: `apps/mobile/src/features/auth/captcha-logic.ts`. */
type Message = { type: 'token'; token: string } | { type: 'interaktion' } | { type: 'fehler' };

function send(message: Message) {
  const app = (window as { ReactNativeWebView?: { postMessage(text: string): void } })
    .ReactNativeWebView;
  app?.postMessage(JSON.stringify(message));
}

export function AppCaptcha() {
  const boxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!TURNSTILE_SITE_KEY) {
      send({ type: 'fehler' });
      return;
    }
    let remove: (() => void) | undefined;
    let active = true;
    loadTurnstile()
      .then((api) => {
        if (!active || !boxRef.current) return;
        const language = new URLSearchParams(window.location.search).get('sprache');
        const id = api.render(boxRef.current, {
          sitekey: TURNSTILE_SITE_KEY,
          language: language === 'en' ? 'en' : 'de',
          theme: 'light',
          // Die App gibt der Seite genau den Platz für das Kästchen (`CaptchaCheck`).
          size: window.innerWidth < 300 ? 'compact' : 'flexible',
          appearance: 'interaction-only',
          'response-field': false,
          callback: (token: string) => send({ type: 'token', token }),
          'before-interactive-callback': () => send({ type: 'interaktion' }),
          'unsupported-callback': () => send({ type: 'fehler' }),
          'error-callback': () => {
            send({ type: 'fehler' });
            return true;
          },
        });
        if (id) remove = () => api.remove(id);
      })
      .catch(() => send({ type: 'fehler' }));
    return () => {
      active = false;
      remove?.();
    };
  }, []);

  return (
    <main>
      <div ref={boxRef} />
    </main>
  );
}
