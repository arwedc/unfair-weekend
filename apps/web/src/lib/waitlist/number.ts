/** Nummer aus der Adresse `/platz/42`, sonst `null`. */
export function readPlaceNumber(value: string): number | null {
  return /^[1-9]\d{0,8}$/.test(value) ? Number(value) : null;
}
