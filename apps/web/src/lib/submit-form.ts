import { startTransition, type FormEvent } from 'react';

/**
 * Schickt ein Formular an seine Server Action, ohne dass React die Felder danach zurücksetzt.
 *
 * Bei `<form action={…}>` leert React 19 das Formular nach jeder Antwort, auch wenn der Server
 * Fehler meldet. Textfelder bekommen die Eingabe über `defaultValue` zurück, `<select>` und
 * gesteuerte Radio-Felder nicht: Sie springen auf den Stand beim Öffnen der Seite, und der
 * zweite Versuch schickt falsche Werte ab. Deshalb in `onSubmit` aufrufen.
 *
 * `action` bleibt zusätzlich am Formular, falls vor dem Laden des Skripts abgeschickt wird.
 */
export function submitWithoutReset(
  event: FormEvent<HTMLFormElement>,
  action: (formData: FormData) => void,
): void {
  event.preventDefault();
  // Mit dem gedrückten Knopf, damit dessen `name` und `value` wie sonst auch mitkommen.
  const { submitter } = event.nativeEvent as SubmitEvent;
  const formData = new FormData(event.currentTarget, submitter);
  startTransition(() => action(formData));
}
