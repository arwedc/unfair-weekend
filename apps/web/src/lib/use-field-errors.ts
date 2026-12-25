'use client';

import { useState, type FormEvent } from 'react';

/**
 * Meldungen an den Feldern, solange sie noch passen: Jede neue Antwort des Servers gilt, und wer
 * ein Feld ändert, sieht dessen Meldung nicht mehr.
 *
 * `onChange` gehört ans `<form>`. `clear` ist für Knöpfe, die den Wert eines Felds setzen, denn
 * dabei feuert kein `change`.
 */
export function useFieldErrors<Field extends string>(answer: {
  errors: Partial<Record<Field, string>>;
}) {
  const [seen, setSeen] = useState(answer);
  const [errors, setErrors] = useState(answer.errors);
  const [changed, setChanged] = useState(false);
  if (answer !== seen) {
    setSeen(answer);
    setErrors(answer.errors);
    setChanged(false);
  }

  function clear(field: string) {
    setChanged(true);
    setErrors((prev) => {
      if (!(field in prev)) return prev;
      const next = { ...prev };
      delete next[field as Field];
      return next;
    });
  }

  return {
    errors,
    /**
     * Die Antwort ist überholt: Seitdem hat jemand etwas geändert, und kein Fehler ist mehr offen.
     * Dann passen auch „Gespeichert.“ und „Bitte die markierten Felder prüfen.“ nicht mehr.
     */
    stale: changed && Object.keys(errors).length === 0,
    clear,
    onChange: (event: FormEvent<HTMLFormElement>) => clear((event.target as HTMLInputElement).name),
  };
}
