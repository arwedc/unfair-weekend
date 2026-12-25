import type { Tables } from '@repo/shared';

export type LocationDetails = Pick<
  Tables<'locations'>,
  'name' | 'street' | 'postal_code' | 'city' | 'lat' | 'lng' | 'phone' | 'website'
>;

/** Felder des Formulars, wie die Parameter von `update_my_location` (ohne `p_`). */
export const LOCATION_FORM_FIELDS = [
  'name',
  'street',
  'postal_code',
  'city',
  'phone',
  'website',
] as const;
export type LocationFormField = (typeof LOCATION_FORM_FIELDS)[number];
export type LocationFormValues = Record<LocationFormField, string>;

export interface LocationFormState {
  errors: Partial<Record<LocationFormField, string>>;
  formError?: string;
  /** Eingaben zum Wiederbefüllen nach einem Fehler bzw. gespeicherte Werte. */
  values: LocationFormValues;
  saved?: boolean;
}

export function locationToFormValues(location: LocationDetails): LocationFormValues {
  return {
    name: location.name,
    street: location.street,
    postal_code: location.postal_code,
    city: location.city,
    phone: location.phone ?? '',
    website: location.website ?? '',
  };
}

type Address = Pick<LocationDetails, 'street' | 'postal_code' | 'city'>;

/** Gleiche Adresse? Dann bleiben die Koordinaten. Leerzeichen und Groß-/Kleinschreibung zählen nicht. */
export function sameAddress(a: Address, b: Address): boolean {
  const key = ({ street, postal_code, city }: Address) =>
    [street, postal_code, city]
      .map((part) => part.trim().replace(/\s+/g, ' ').toLowerCase())
      .join('|');
  return key(a) === key(b);
}

/**
 * Webadresse mit `https://`, auch wenn nur „www.cafe.de“ dasteht. Leer bleibt leer, `null` heißt
 * ungültig. In der App führt der Link direkt dorthin, deshalb nur echte Webadressen.
 */
export function normalizeWebsite(input: string): string | null {
  const value = input.trim();
  if (!value) return '';
  const withScheme = /^https?:\/\//i.test(value) ? value : `https://${value}`;
  try {
    const url = new URL(withScheme);
    const isPlain = !url.username && !url.password;
    // `cafe.de` ja, `cafe`, `@cafe_ms` und `mailto:info@cafe.de` nein.
    return isPlain && /[^.]\.[^.]/.test(url.hostname) ? withScheme : null;
  } catch {
    return null;
  }
}

/** Sieht die Eingabe wie eine Telefonnummer aus? Leer ist erlaubt. */
export function isPhoneLike(input: string): boolean {
  const value = input.trim();
  if (!value) return true;
  return /^\+?[\d\s()/.–-]+$/.test(value) && value.replace(/\D/g, '').length >= 5;
}
