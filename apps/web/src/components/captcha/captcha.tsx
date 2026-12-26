'use client';

import { useEffect, useRef, useState } from 'react';
import { Notice } from '@/components/ui';
import { CAPTCHA_FIELD, TURNSTILE_SITE_KEY } from '@/lib/captcha';
import { useT } from '@/lib/i18n/context';
import { loadTurnstile, type TurnstileApi } from './turnstile-script';

/**
 * Unsichtbare Prüfung, ob ein Mensch das Formular ausfüllt. Nur wenn Cloudflare zweifelt,
 * erscheint ein Kästchen. Gehört in jedes Formular, das jemanden anmeldet, registriert oder einen
 * Code verschickt.
 *
 * `answer` ist der Stand nach der letzten Antwort des Servers: Jedes Ergebnis gilt nur einmal,
 * also braucht der nächste Versuch ein neues.
 */
export function Captcha({ answer }: { answer: unknown }) {
  return TURNSTILE_SITE_KEY ? <Turnstile answer={answer} /> : null;
}

function Turnstile({ answer }: { answer: unknown }) {
  const { t, locale } = useT();
  const boxRef = useRef<HTMLDivElement>(null);
  const widgetRef = useRef<{ api: TurnstileApi; id: string } | null>(null);
  const [token, setToken] = useState('');
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    loadTurnstile()
      .then((api) => {
        if (!active || !boxRef.current) return;
        const id = api.render(boxRef.current, {
          sitekey: TURNSTILE_SITE_KEY,
          language: locale,
          theme: 'light',
          // Die normale Größe braucht 300 px. Die Breite kommt vom Formular, weil das leere Feld
          // selbst ausgeblendet ist und keine hat.
          size: (boxRef.current.parentElement?.clientWidth ?? 300) < 300 ? 'compact' : 'flexible',
          appearance: 'interaction-only',
          'response-field': false,
          callback: (value: string) => {
            setToken(value);
            setFailed(false);
          },
          'expired-callback': () => setToken(''),
          'error-callback': () => {
            setToken('');
            setFailed(true);
            // Verhindert, dass Turnstile den Fehler zusätzlich in die Konsole wirft
            return true;
          },
        });
        if (id) widgetRef.current = { api, id };
      })
      .catch(() => {
        if (active) setFailed(true);
      });
    return () => {
      active = false;
      widgetRef.current?.api.remove(widgetRef.current.id);
      widgetRef.current = null;
    };
  }, [locale]);

  const answerRef = useRef(answer);
  useEffect(() => {
    if (answerRef.current === answer) return;
    answerRef.current = answer;
    setToken('');
    widgetRef.current?.api.reset(widgetRef.current.id);
  }, [answer]);

  return (
    <>
      <input type="hidden" name={CAPTCHA_FIELD} value={token} />
      {/* Leer ohne eigenen Abstand: Meist ist hier nichts zu sehen */}
      <div ref={boxRef} className="empty:hidden" />
      {failed ? <Notice tone="warning">{t.account.errors.captchaBlocked}</Notice> : null}
    </>
  );
}
