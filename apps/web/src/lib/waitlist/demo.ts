import { OFFER_CATEGORIES } from '@repo/shared';
import { randomLook } from '@/lib/queue/look';
import { steadyRandom } from '@/lib/queue/random';
import type { MailLink, Place, Waiter, Waitlist } from './types';

const HEAD = 120;
const TAIL = 240;

/**
 * Wann der Laden beim Ansehen aufgeht. `tage=3` in drei Tagen, `tage=0` hat er schon auf, und jedes
 * andere Wort (`tage=offen`) heißt: noch kein Datum. `start=10` öffnet in zehn Sekunden.
 */
export function demoLaunch(now: number, days = '42', seconds?: string): string | null {
  if (seconds !== undefined) return new Date(now + Number(seconds) * 1000).toISOString();
  const count = Number(days);
  // Nicht genau auf den Tag, sonst steht hinter den Tagen überall null.
  return Number.isFinite(count)
    ? new Date(now + (count * 24 - 5.3) * 3_600_000).toISOString()
    : null;
}

/**
 * Erfundene Schlange zum Ansehen beim Entwickeln: `/?demo=240`. Im Betrieb gibt es sie nicht, dort
 * stehen nur echte Leute.
 */
export function demoWaitlist(people: number, launchAt: string | null): Waitlist {
  const random = steadyRandom(4711);
  const all: Waiter[] = Array.from({ length: people }, (_, index) => ({
    number: index + 1,
    figure: randomLook(undefined, random),
    category:
      random() < 0.45
        ? (OFFER_CATEGORIES[Math.floor(random() * OFFER_CATEGORIES.length)] ?? null)
        : null,
    invited: random() < 0.12 ? 1 + Math.floor(random() * 5) : 0,
  }));
  return {
    status: {
      launchAt,
      people,
      muenster: Math.round(people * 0.56),
      koeln: Math.round(people * 0.37),
      nextNumber: people + 1,
      partners: Math.min(9, people),
    },
    figures: people > HEAD + TAIL ? [...all.slice(0, HEAD), ...all.slice(-TAIL)] : all,
  };
}

/** Der Link aus der Mail zum Ansehen: `/?demo=240#platz=demo`, mit einem anderen Schlüssel „weg“. */
export function demoPlace(
  waitlist: Waitlist | null,
  key: string | null,
): { place: Place | null; mailLink: MailLink | null } {
  if (key === null) return { place: null, mailLink: null };
  const waiter = waitlist?.figures.at(-12) ?? waitlist?.figures.at(-1);
  if (key !== 'demo' || !waiter) return { place: null, mailLink: { state: 'gone' } };
  const people = waitlist?.status.people ?? 0;
  return {
    place: {
      token: 'demo',
      number: waiter.number,
      figure: waiter.figure,
      city: 'muenster',
      categories: waiter.category ? [waiter.category] : [],
      ahead: waiter.number - 1,
      behind: people - waiter.number,
      invited: waiter.invited,
      confirmed: false,
      unconfirmedEmail: 'name@beispiel.de',
    },
    mailLink: { state: 'stamp', key },
  };
}
