/** Ergebnis einer Aktion im Admin-Bereich: Fehler am Knopf oder Meldung über der Liste. */
export interface AdminActionState {
  error?: string;
  done?: string;
}

export type AdminAction = (prev: AdminActionState, formData: FormData) => Promise<AdminActionState>;

export const REASON_MAX = 500;
export const REASON_MIN = 3;

/** Auswahl für die Dauer einer Sperre in Tagen. `block_user` erlaubt höchstens zehn Jahre. */
export const BLOCK_DAYS = [7, 30, 90, 365, 3650] as const;
export type BlockDays = (typeof BLOCK_DAYS)[number];
export const DEFAULT_BLOCK_DAYS: BlockDays = 30;

/** Liest die gewählte Dauer. `null`, wenn sie nicht zur Auswahl steht. */
export function readBlockDays(value: FormDataEntryValue | null): BlockDays | null {
  return BLOCK_DAYS.find((days) => String(days) === value) ?? null;
}

/** Prüft den Grund einer Aktion. Liefert die Art des Problems oder `null`. */
export function reasonProblem(reason: string, required: boolean): 'length' | 'tooLong' | null {
  if (required && (reason.length < REASON_MIN || reason.length > REASON_MAX)) return 'length';
  return reason.length > REASON_MAX ? 'tooLong' : null;
}
