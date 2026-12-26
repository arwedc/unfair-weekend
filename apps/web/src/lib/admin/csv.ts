/**
 * Eine Zelle für die Tabelle. Adressen gibt jeder frei ein: Was mit `=`, `+`, `-` oder `@` beginnt,
 * würde Excel als Formel ausführen, deshalb steht dort ein Hochkomma davor.
 */
function cell(value: string | number): string {
  const text = String(value);
  const safe = typeof value === 'string' && /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
  return /[";\n\r]/.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe;
}

/** CSV für deutsches Excel: Semikolon, CRLF und Kennung für UTF-8, sonst fehlen die Umlaute. */
export function toCsv(rows: readonly (readonly (string | number)[])[]): string {
  return `\uFEFF${rows.map((row) => row.map(cell).join(';')).join('\r\n')}\r\n`;
}
