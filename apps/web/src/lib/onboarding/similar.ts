import type { Tables } from '@repo/shared';

export type ComparableLocation = Pick<
  Tables<'locations'>,
  'id' | 'name' | 'street' | 'postal_code' | 'phone'
>;

export type Similarity = 'name' | 'address' | 'phone';

/** Nur Buchstaben und Ziffern, klein. „Café Morgenrot!“ und „Café  Morgenrot“ sind dasselbe. */
const plain = (value: string) => value.toLocaleLowerCase('de').replace(/[^\p{L}\p{N}]/gu, '');

const address = ({ street, postal_code }: ComparableLocation) =>
  plain(street.replace(/stra(ß|ss)e/gi, 'str')) + plain(postal_code);

/** Rufnummer ohne Landes- und Ortsvorwahl-Null: „+49 251 …“ und „0251 …“ sind dieselbe. */
const phone = (value: string | null) =>
  (value ?? '')
    .replace(/^\s*(\+|00)49/, '')
    .replace(/\D/g, '')
    .replace(/^0+/, '');

function sameName(a: string, b: string): boolean {
  const [short = '', long = ''] = [plain(a), plain(b)].sort((x, y) => x.length - y.length);
  return short === long || (short.length >= 6 && long.includes(short));
}

/** Worin sich ein neuer Antrag und ein vorhandener Standort gleichen. Leer: gar nicht. */
export function similarities(a: ComparableLocation, b: ComparableLocation): Similarity[] {
  const found: Similarity[] = [];
  if (sameName(a.name, b.name)) found.push('name');
  if (address(a) === address(b)) found.push('address');
  if (phone(a.phone).length >= 5 && phone(a.phone) === phone(b.phone)) found.push('phone');
  return found;
}
