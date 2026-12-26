/**
 * Rechtstexte für Website und App: Impressum, Datenschutzerklärung und Bedingungen.
 * Eigener Einstieg (`@repo/shared/legal`), damit sie nur dort geladen werden, wo sie stehen.
 *
 * @example
 *   const page = legalDocument('datenschutz', 'de', { operator, email });
 */
import type { Locale } from '../i18n/locale';
import { LEGAL_REVIEWED, legalFacts, type LegalInput } from './facts';
import { LEGAL_TEXTS_DE } from './texts.de';
import { LEGAL_TEXTS_EN } from './texts.en';
import type { LegalPage, LegalText } from './types';

export * from './facts';
export * from './links';
export * from './types';

export interface LegalDocument extends LegalText {
  /** Noch nicht gültig: Angaben fehlen, oder die Texte sind nicht rechtlich geprüft. */
  draft: boolean;
  /** Fehlende Angaben, die auf dieser Seite stehen müssten. */
  missing: string[];
}

export function legalDocument(page: LegalPage, locale: Locale, input: LegalInput): LegalDocument {
  const { facts, missing } = legalFacts(input, locale);
  const text = (locale === 'en' ? LEGAL_TEXTS_EN : LEGAL_TEXTS_DE)[page](facts);
  const all = JSON.stringify(text);
  const missingHere = missing.filter((label) => all.includes(`[${label}]`));
  return { ...text, draft: !LEGAL_REVIEWED || missingHere.length > 0, missing: missingHere };
}

/** Titel für Links und Überschriften, ohne die ganzen Texte zusammenzubauen. */
export const LEGAL_TITLES: Record<Locale, Record<LegalPage, string>> = {
  de: {
    impressum: 'Impressum',
    datenschutz: 'Datenschutz',
    nutzungsbedingungen: 'Nutzungsbedingungen',
    partnerbedingungen: 'Partnerbedingungen',
  },
  en: {
    impressum: 'Legal notice',
    datenschutz: 'Privacy',
    nutzungsbedingungen: 'Terms of use',
    partnerbedingungen: 'Partner terms',
  },
};
