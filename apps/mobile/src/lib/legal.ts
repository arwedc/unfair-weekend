/** Betreiber und Postfach für die Rechtstexte, siehe docs/RECHTSTEXTE.md. */
import { parseOperator, type LegalInput } from '@repo/shared/legal';

import { env } from './env';

export const LEGAL_INPUT: LegalInput = {
  operator: parseOperator(env.operator),
  email: env.contactEmail,
};
