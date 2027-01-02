/**
 * Angaben, die in den Rechtstexten stehen, aber von uns abhängen und nicht vom Text:
 * wer Hereinspaziert betreibt, welche Dienstleister mitarbeiten und welche Regeln gelten.
 *
 * Solange etwas fehlt, steht im Text ein Platzhalter in eckigen Klammern, und die Seite sagt oben,
 * dass sie ein Entwurf ist.
 */
import * as z from 'zod';
import type { Locale } from '../i18n/locale';

/** Stand der Texte. Bei jeder inhaltlichen Änderung anpassen. */
export const LEGAL_UPDATED = '2026-12-27';

/** Erst auf `true` setzen, wenn eine Anwältin oder ein Anwalt die Texte geprüft hat. */
export const LEGAL_REVIEWED: boolean = false;

/** Dienstleister, die noch nicht feststehen. Hier eintragen, sobald ihr euch entschieden habt. */
export interface LegalService {
  name: string;
  country: Record<Locale, string>;
}
export const WEB_HOST: LegalService | null = null;
export const EMAIL_SERVICE: LegalService | null = null;

/**
 * Werte aus den Admin-Einstellungen, die auch in den Bedingungen stehen. Wer sie dort ändert, muss
 * die Bedingungen mit ändern (und das ankündigen). Der Admin-Bereich weist darauf hin.
 */
export const LEGAL_RULES = {
  min_discount_percent: 20,
  cancel_deadline_hours: 3,
  no_show_limit: 2,
  block_days: 30,
  max_active_vouchers: 5,
  max_claims_per_day: 10,
} as const;
export type LegalRule = keyof typeof LEGAL_RULES;

/** Welche Einstellungen weichen von den Bedingungen ab? */
export function rulesOutOfSync(settings: Partial<Record<LegalRule, number>>): LegalRule[] {
  return (Object.keys(LEGAL_RULES) as LegalRule[]).filter(
    (rule) => settings[rule] !== undefined && settings[rule] !== LEGAL_RULES[rule],
  );
}

const line = z.string().trim().min(1);

/** Betreiber für Impressum, Datenschutzerklärung und Bedingungen. */
const operatorSchema = z.strictObject({
  /** Firma mit Rechtsform, z. B. „Muster UG (haftungsbeschränkt)“ */
  name: line,
  street: line,
  postalCode: line,
  city: line,
  /** Wer die Firma vertritt (Geschäftsführung) */
  representatives: z.array(line).min(1),
  /** z. B. „Amtsgericht Münster, HRB 12345“ */
  register: line.optional(),
  /** Umsatzsteuer-ID oder Wirtschafts-ID, falls vorhanden */
  vatId: line.optional(),
  phone: line.optional(),
});
export type LegalOperator = z.infer<typeof operatorSchema>;

/**
 * Liest den Betreiber aus der `.env`. Er steht dort und nicht hier, weil das Repo öffentlich ist.
 * Leer heißt: noch nicht eingetragen. Unleserliches bricht ab, damit der Fehler beim Bauen
 * auffällt und nicht erst, wenn das Impressum online leer ist.
 *
 * @example
 *   parseOperator('{"name":"Muster UG (haftungsbeschränkt)","street":"Beispielweg 1", … }')
 */
export function parseOperator(raw: string | undefined): LegalOperator | null {
  const text = raw?.trim();
  if (!text) return null;
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    throw new Error('Angaben zum Betreiber: kein gültiges JSON (Vorlage in der .env.example).');
  }
  const parsed = operatorSchema.safeParse(value);
  if (parsed.success) return parsed.data;
  const fields = parsed.error.issues.map(
    (issue) => issue.path.join('.') || ('keys' in issue ? issue.keys.join(', ') : 'Format'),
  );
  throw new Error(`Angaben zum Betreiber fehlen oder stimmen nicht: ${fields.join(', ')}.`);
}

/** Was App und Website über sich wissen. */
export interface LegalInput {
  operator: LegalOperator | null;
  /** Postfach für Fragen, aus der `.env` */
  email: string | null;
}

/** Fertige Angaben für die Texte, mit Platzhaltern für alles, was noch fehlt. */
export interface LegalFacts {
  name: string;
  /** Mit Zeilenumbruch, fürs Impressum */
  address: string;
  representatives: string;
  email: string;
  phone: string | null;
  register: string;
  vatId: string | null;
  webHost: string;
  emailService: string;
}

const PLACEHOLDERS: Record<Locale, Record<RequiredFact, string>> = {
  de: {
    name: 'Name der Firma',
    address: 'Anschrift',
    representatives: 'Geschäftsführung',
    email: 'E-Mail-Adresse',
    register: 'Registergericht und Nummer',
    webHost: 'Hosting der Website',
    emailService: 'E-Mail-Dienst',
  },
  en: {
    name: 'company name',
    address: 'address',
    representatives: 'management',
    email: 'email address',
    register: 'register court and number',
    webHost: 'website hosting provider',
    emailService: 'email service',
  },
};
type RequiredFact = Exclude<keyof LegalFacts, 'phone' | 'vatId'>;

const serviceName = (service: LegalService | null, locale: Locale) =>
  service && `${service.name} (${service.country[locale]})`;

/** Angaben für die Texte und die Liste dessen, was noch fehlt. */
export function legalFacts(
  { operator, email }: LegalInput,
  locale: Locale,
): { facts: LegalFacts; missing: string[] } {
  const known: Record<RequiredFact, string | null | undefined> = {
    name: operator?.name,
    address: operator && `${operator.street}\n${operator.postalCode} ${operator.city}`,
    representatives: operator?.representatives.join(', '),
    email: email && `[${email}](mailto:${email})`,
    register: operator?.register,
    webHost: serviceName(WEB_HOST, locale),
    emailService: serviceName(EMAIL_SERVICE, locale),
  };
  const missing: string[] = [];
  const filled = {} as Record<RequiredFact, string>;
  for (const [key, label] of Object.entries(PLACEHOLDERS[locale]) as [RequiredFact, string][]) {
    const value = known[key];
    if (!value) missing.push(label);
    filled[key] = value || `[${label}]`;
  }
  return {
    facts: { ...filled, phone: operator?.phone ?? null, vatId: operator?.vatId ?? null },
    missing,
  };
}
