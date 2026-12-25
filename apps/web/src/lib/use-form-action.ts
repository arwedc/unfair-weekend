'use client';

import { unstable_isUnrecognizedActionError, unstable_rethrow } from 'next/navigation';
import { useActionState } from 'react';
import { useT } from '@/lib/i18n/context';

/** Ist die Anmeldung weg? Dann leitet `proxy.ts` die geschützten Seiten zum Login um. */
async function isSignedOut(): Promise<boolean> {
  try {
    const response = await fetch(window.location.href, { method: 'HEAD', redirect: 'manual' });
    return response.type === 'opaqueredirect';
  } catch {
    return false;
  }
}

/**
 * `useActionState` für Formulare: Die Seite bleibt stehen, wenn das Absenden scheitert (kein Netz,
 * Server nicht erreichbar, in einem anderen Tab abgemeldet). Sonst ersetzt die Fehlerseite das
 * Formular, und alle Eingaben sind weg. `withError` baut die Meldung in den letzten Stand ein.
 *
 * Es wird nie von selbst noch einmal abgeschickt: Vielleicht ging nur die Antwort verloren, und
 * die Aktion ist längst ausgeführt.
 *
 * Klicks, bevor das Skript geladen ist, holt React nach. Was bis dahin getippt wurde, bewahrt
 * `useEarlyInput`.
 */
export function useFormAction<State>(
  action: (previous: Awaited<State>, formData: FormData) => Promise<State>,
  initialState: Awaited<State>,
  withError: (previous: Awaited<State>, message: string, formData: FormData) => State,
) {
  const { t } = useT();
  return useActionState<State, FormData>(async (previous, formData) => {
    try {
      return await action(previous, formData);
    } catch (error) {
      // Weiterleitungen kommen auch als Fehler an und gehören Next.js.
      unstable_rethrow(error);
      console.error(error);
      if (unstable_isUnrecognizedActionError(error)) {
        return withError(previous, t.common.outdated, formData);
      }
      const message = (await isSignedOut()) ? t.common.signedOut : t.common.noAnswer;
      return withError(previous, message, formData);
    }
  }, initialState);
}
