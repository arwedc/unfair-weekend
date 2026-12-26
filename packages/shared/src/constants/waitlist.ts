import { Constants, type Enums } from '../types';

/** Stadt auf der Warteliste (Postgres-Enum `waitlist_city`). Zum Start gibt es Münster und Köln. */
export const WAITLIST_CITIES = Constants.public.Enums.waitlist_city;
export type WaitlistCity = Enums<'waitlist_city'>;

export const WAITLIST_CITY_LABELS = {
  muenster: 'Münster',
  koeln: 'Köln',
  andere: 'Woanders',
} as const satisfies Record<WaitlistCity, string>;

/**
 * So viele Tage nach der Bestätigungsmail verfällt ein Platz ohne bestätigte Adresse. Gelöscht wird
 * in `private.run_cleanup`, ein Test in tooling/db prüft, dass beide Werte und die Mail zusammenpassen.
 */
export const WAITLIST_CONFIRM_DAYS = 7;
