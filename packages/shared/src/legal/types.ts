/** Seiten mit Rechtstexten. Die Namen sind zugleich die Adressen auf der Website und in der App. */
export const LEGAL_PAGES = [
  'impressum',
  'datenschutz',
  'nutzungsbedingungen',
  'partnerbedingungen',
] as const;
export type LegalPage = (typeof LEGAL_PAGES)[number];

export function isLegalPage(value: unknown): value is LegalPage {
  return typeof value === 'string' && (LEGAL_PAGES as readonly string[]).includes(value);
}

/** Wohin Verweise in den Texten führen. App und Website setzen das selbst in ihre Adressen um. */
export const LEGAL_LINK_TARGETS = [...LEGAL_PAGES, 'konto-loeschen'] as const;
export type LegalLinkTarget = (typeof LEGAL_LINK_TARGETS)[number];

/** Zeile aus Bezeichnung und Angabe. Zeilenumbrüche in `value` bleiben stehen (Anschrift). */
export interface LegalFact {
  label: string;
  value: string;
}

/** Absatz, Liste oder Angaben. In allen Texten sind Verweise erlaubt, siehe `parseLegalText`. */
export type LegalBlock = string | readonly string[] | { readonly facts: readonly LegalFact[] };

export interface LegalSection {
  /** Sprungmarke, in beiden Sprachen gleich. */
  id: string;
  title: string;
  blocks: readonly LegalBlock[];
}

export interface LegalText {
  title: string;
  intro?: string;
  sections: readonly LegalSection[];
}
