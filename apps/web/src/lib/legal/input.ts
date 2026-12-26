import { parseOperator, type LegalInput } from '@repo/shared/legal';
import { CONTACT_EMAIL } from '@/lib/contact';

/** Betreiber und Postfach für die Rechtstexte, siehe `docs/RECHTSTEXTE.md`. */
export const LEGAL_INPUT: LegalInput = {
  operator: parseOperator(process.env.NEXT_PUBLIC_OPERATOR),
  email: CONTACT_EMAIL || null,
};
