import { Constants, type Enums } from '../types';

/** Stadt auf der Warteliste (Postgres-Enum `waitlist_city`). Zum Start gibt es Münster und Köln. */
export const WAITLIST_CITIES = Constants.public.Enums.waitlist_city;
export type WaitlistCity = Enums<'waitlist_city'>;

export const WAITLIST_CITY_LABELS = {
  muenster: 'Münster',
  koeln: 'Köln',
  andere: 'Woanders',
} as const satisfies Record<WaitlistCity, string>;
