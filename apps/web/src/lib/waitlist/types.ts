import type { OfferCategory, WaitlistCity } from '@repo/shared';

/** Stand der Warteliste aus `get_waitlist_status()`. */
export interface WaitlistStatus {
  /** Zeitpunkt des Starts (ISO), `null`, solange er offen ist. */
  launchAt: string | null;
  people: number;
  muenster: number;
  koeln: number;
  nextNumber: number;
  /** Unternehmen, die freigeschaltet sind und einen Zugang haben. */
  partners: number;
}

/** Eine Person in der Schlange. Mehr ist nicht öffentlich. */
export interface Waiter {
  number: number;
  /** Aussehen als Code, siehe `lib/queue/look.ts`. */
  figure: string;
  /** Was sie in der Hand trägt. */
  category: OfferCategory | null;
  /** So viele hat sie mitgebracht, dafür trägt sie eine Kiepe. */
  invited: number;
}

export interface Waitlist {
  status: WaitlistStatus;
  /** Nach Nummer sortiert. Bei langer Schlange nur Anfang und Ende. */
  figures: readonly Waiter[];
}

/** Der eigene Platz. `token` ist der einzige Schlüssel dazu und liegt nur in diesem Browser. */
export interface Place {
  token: string;
  number: number;
  figure: string;
  city: WaitlistCity;
  categories: readonly OfferCategory[];
  ahead: number;
  behind: number;
  invited: number;
}
