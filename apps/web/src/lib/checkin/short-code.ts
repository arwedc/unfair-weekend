const CODE_LENGTH = 6;

/**
 * Formt eine Eingabe beim Tippen zu „K7Q-4MX“. Alles, was länger ist (ein eingefügter QR-Link oder
 * Token), bleibt unverändert: Dort zählen Groß- und Kleinbuchstaben.
 */
export function formatShortCodeInput(value: string): string {
  const clean = value.replace(/[^A-Za-z0-9]/g, '').toUpperCase();
  if (clean.length > CODE_LENGTH) return value;
  return clean.length > 3 ? `${clean.slice(0, 3)}-${clean.slice(3)}` : clean;
}
