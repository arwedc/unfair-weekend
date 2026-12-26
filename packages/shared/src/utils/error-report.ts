/**
 * Macht einen Absturzbericht anonym, bevor er das Gerät oder den Server verlässt. So steht es in
 * der Datenschutzerklärung: was passiert ist, Gerät, System und Version, aber keine Namen,
 * Adressen und Codes.
 *
 * App und Website geben das als `beforeSend` an Sentry. Der Typ ist bewusst lose, damit
 * packages/shared nicht von Sentry abhängt.
 */

/** Diese Teile fallen ganz weg: Person, Anfrage samt Cookies, Verlauf der Klicks und Aufrufe. */
const DROPPED = ['user', 'request', 'breadcrumbs', 'extra', 'server_name'] as const;

// Ohne Lookbehind: Safari vor 16.4 kennt es nicht und würde die ganze Seite nicht laden.
const PATTERNS: [RegExp, string][] = [
  // Sitzungen (JWT), vor den allgemeinen langen Zeichenfolgen
  [/eyJ[\w-]+\.[\w-]+(?:\.[\w-]*)?/g, '[Token]'],
  // Endung nur aus Buchstaben: Sonst träfe es auch Ordner wie `next@16.5.3` in Dateipfaden
  [/[^\s@"'<>()/]+@[^\s@"'<>()/]+\.[a-zäöüß]{2,}(?![\w-])/gi, '[E-Mail]'],
  // Alles hinter ? oder # einer Adresse: Dort stehen Suchbegriffe und Anmeldecodes
  [/((?:https?|unfairweekend|exp):\/\/[^\s?#"')]+)[?#][^\s"')]*/g, '$1'],
  // Gutschein: QR-Token in Adressen und im Text, danach der Kurzcode
  [/(\/einloesen\/)[^\s/"')]+/g, '$1[Code]'],
  [/(^|[^\w-])[\w-]{43}(?![\w-])/g, '$1[Code]'],
  [/(^|[^\w-])[A-Z0-9]{3}-[A-Z0-9]{3}(?![\w-])/g, '$1[Code]'],
  // Code aus der E-Mail, aber keine Stelle im Programm wie `main.jsbundle:1:123456`
  [/(^|[^\w.:-]|\D:)\d{6}(?![\w.-]|:\d)/g, '$1[Zahl]'],
];

export function scrubText(value: string): string {
  return PATTERNS.reduce(
    (text, [pattern, replacement]) => text.replace(pattern, replacement),
    value,
  );
}

function scrubValue(value: unknown, depth: number): unknown {
  if (typeof value === 'string') return scrubText(value);
  if (typeof value !== 'object' || value === null) return value;
  // Sehr tiefe oder zyklische Daten braucht kein Bericht
  if (depth > 12) return undefined;
  if (Array.isArray(value)) return value.map((entry) => scrubValue(entry, depth + 1));
  return Object.fromEntries(
    Object.entries(value).map(([key, entry]) => [key, scrubValue(entry, depth + 1)]),
  );
}

/** Interne Kennungen, die wie ein Code aussehen können, aber zum Bericht gehören. */
const KEPT = ['event_id', 'release', 'dist', 'sdk', 'debug_meta', 'sdkProcessingMetadata'];

export function scrubErrorReport<Report extends object>(report: Report): Report {
  const clean: { contexts?: { device?: { name?: unknown } } } = Object.fromEntries(
    Object.entries(report)
      .filter(([key]) => !(DROPPED as readonly string[]).includes(key))
      .map(([key, value]) => [key, KEPT.includes(key) ? (value as unknown) : scrubValue(value, 0)]),
  );
  // Selbst vergeben, oft mit Vornamen („Mias Handy“). Das Modell steht daneben.
  delete clean.contexts?.device?.name;
  return clean as Report;
}
