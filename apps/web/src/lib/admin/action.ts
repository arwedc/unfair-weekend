/** Ergebnis einer Aktion im Admin-Bereich: Fehler am Knopf oder Meldung über der Liste. */
export interface AdminActionState {
  error?: string;
  done?: string;
}

export type AdminAction = (prev: AdminActionState, formData: FormData) => Promise<AdminActionState>;

export const REASON_MAX = 500;
export const REASON_MIN = 3;

/** Prüft den Grund einer Aktion. Liefert die Art des Problems oder `null`. */
export function reasonProblem(reason: string, required: boolean): 'length' | 'tooLong' | null {
  if (required && (reason.length < REASON_MIN || reason.length > REASON_MAX)) return 'length';
  return reason.length > REASON_MAX ? 'tooLong' : null;
}
