/** Verweise in den Rechtstexten: `[Text](Ziel)`. Alles andere bleibt, wie es ist. */
import { LEGAL_LINK_TARGETS, type LegalLinkTarget } from './types';

export type LegalTextPart =
  | { text: string }
  /** Seite von uns, die App und Website selbst verlinken */
  | { text: string; page: LegalLinkTarget }
  /** Adresse im Netz oder `mailto:` */
  | { text: string; href: string };

const LINK = /\[([^\][]+)\]\(([^()\s]+)\)/g;

const isPage = (target: string): target is LegalLinkTarget =>
  (LEGAL_LINK_TARGETS as readonly string[]).includes(target);

/**
 * Zerlegt einen Text in Stücke mit und ohne Verweis.
 * @example parseLegalText('Mehr im [Impressum](impressum).')
 *   // [{ text: 'Mehr im ' }, { text: 'Impressum', page: 'impressum' }, { text: '.' }]
 */
export function parseLegalText(text: string): LegalTextPart[] {
  const parts: LegalTextPart[] = [];
  let end = 0;
  for (const match of text.matchAll(LINK)) {
    const [whole, label = '', target = ''] = match;
    if (match.index > end) parts.push({ text: text.slice(end, match.index) });
    parts.push(isPage(target) ? { text: label, page: target } : { text: label, href: target });
    end = match.index + whole.length;
  }
  if (end < text.length) parts.push({ text: text.slice(end) });
  return parts;
}
