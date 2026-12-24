const UUID_PATTERN = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

/**
 * Sieht der Wert wie eine UUID aus? Für IDs aus der Adresszeile oder aus Formularen: Postgres
 * lehnt andere Werte mit einem Fehler ab, dabei heißt das nur „gibt es nicht“.
 */
export function isUuid(value: string): boolean {
  return UUID_PATTERN.test(value);
}
