import Link from 'next/link';
import { parseLegalText } from '@repo/shared/legal';

/** Text mit Verweisen der Form `[Text](datenschutz)`, siehe `parseLegalText`. */
export function LegalInline({ text }: { text: string }) {
  const className = 'font-semibold text-text-link underline-offset-2 hover:underline';
  return parseLegalText(text).map((part, index) => {
    if ('page' in part) {
      return (
        <Link key={index} href={`/${part.page}`} className={className}>
          {part.text}
        </Link>
      );
    }
    if ('href' in part) {
      return (
        <a key={index} href={part.href} className={`${className} break-words`}>
          {part.text}
        </a>
      );
    }
    return part.text;
  });
}
