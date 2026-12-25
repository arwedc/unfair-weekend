'use client';

import { unstable_isUnrecognizedActionError, unstable_rethrow } from 'next/navigation';
import { useActionState } from 'react';
import { useT } from '@/lib/i18n/context';

/**
 * `useActionState` für Formulare: Die Seite bleibt stehen, wenn auf das Absenden keine Antwort
 * kommt (kein Netz, Server nicht erreichbar). Sonst ersetzt die Fehlerseite das Formular, und alle
 * Eingaben sind weg. `withError` baut die Meldung in den letzten Stand ein.
 *
 * Es wird nie von selbst noch einmal abgeschickt: Vielleicht ging nur die Antwort verloren, und
 * die Aktion ist längst ausgeführt.
 *
 * Auch gut für Klicks, bevor das Skript geladen ist: React holt sie nach. Hinge die Server Action
 * direkt am Formular, bliebe die Seite dann leer (siehe `LocaleSwitcher`).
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
      const outdated = unstable_isUnrecognizedActionError(error);
      return withError(previous, outdated ? t.common.outdated : t.common.noAnswer, formData);
    }
  }, initialState);
}
