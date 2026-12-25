'use client';

import { useEffect, useRef, type RefObject } from 'react';

type FormControl = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;

interface EarlyInput {
  field: FormControl;
  value: string;
  checked: boolean;
}

function isCheckable(field: FormControl): field is HTMLInputElement {
  return field.type === 'checkbox' || field.type === 'radio';
}

/** Weicht das Feld von dem Stand ab, den der Server geschickt hat? */
function isChanged(field: FormControl): boolean {
  if (field instanceof HTMLSelectElement) {
    const initial = [...field.options].findIndex((option) => option.defaultSelected);
    return field.selectedIndex !== Math.max(initial, 0);
  }
  // Bei Radio-Feldern zählt nur das neu gewählte, das alte geht von selbst aus.
  if (field.type === 'radio') return isCheckable(field) && field.checked && !field.defaultChecked;
  if (isCheckable(field)) return field.checked !== field.defaultChecked;
  return field.value !== field.defaultValue;
}

function readEarlyInput(): EarlyInput[] {
  if (typeof document === 'undefined') return [];
  return [...document.querySelectorAll<FormControl>('input:not([type=file]), textarea, select')]
    .filter(isChanged)
    .map((field) => ({
      field,
      value: field.value,
      checked: isCheckable(field) && field.checked,
    }));
}

/** Trägt die Eingabe noch einmal ein, diesmal mit `onChange`. */
function replay({ field, value, checked }: EarlyInput): void {
  if (isCheckable(field)) {
    field.checked = !checked;
    field.click();
  } else if (field instanceof HTMLSelectElement) {
    field.value = value;
    field.dispatchEvent(new Event('change', { bubbles: true }));
  } else {
    const current = isChanged(field) ? field.value : value;
    // React meldet nur, was sich seit dem letzten Setzen von `value` geändert hat. Deshalb erst den
    // alten Stand setzen und dann an React vorbei den neuen, so wie der Browser beim Tippen.
    field.value = field.defaultValue;
    const prototype: unknown = Object.getPrototypeOf(field);
    Object.getOwnPropertyDescriptor(prototype, 'value')?.set?.call(field, current);
    field.dispatchEvent(new Event('input', { bubbles: true }));
  }
}

/**
 * Rettet Eingaben, die jemand macht, bevor das Skript der Seite geladen ist.
 *
 * React übernimmt solche Felder ohne `onChange`: Der Text steht noch da, der Zustand kennt ihn aber
 * nicht und überschreibt ihn bei der nächsten Änderung. Ausgefüllte `<textarea>` setzt React sogar
 * sofort zurück. Deshalb vor dem Übernehmen lesen und die Änderung danach nachreichen. Gehört in
 * jedes Formular mit `value`, `checked` oder ausgefüllter `<textarea>`.
 */
export function useEarlyInput(container: RefObject<HTMLElement | null>): void {
  const early = useRef<EarlyInput[]>(null);
  if (early.current === null) early.current = readEarlyInput();

  useEffect(() => {
    // Nur einmal: Kommt die Seite später aus dem Hintergrund zurück, gelten die neueren Eingaben.
    const own = early.current?.filter(({ field }) => container.current?.contains(field)) ?? [];
    early.current = [];
    // Erst nach dem Effekt, damit jede Änderung verarbeitet ist, bevor die nächste kommt.
    queueMicrotask(() => own.forEach(replay));
  }, [container]);
}
