import { OFFER_CATEGORIES } from '@repo/shared';
import { randomLook } from '@/lib/queue/look';
import { steadyRandom } from '@/lib/queue/random';
import type { Waiter, Waitlist } from './types';

const HEAD = 120;
const TAIL = 240;

/**
 * Erfundene Schlange zum Ansehen beim Entwickeln: `/?demo=240`. Im Betrieb gibt es sie nicht, dort
 * stehen nur echte Leute.
 */
export function demoWaitlist(people: number, now: number, days: number | null = 42): Waitlist {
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
      launchAt: days === null ? null : new Date(now + (days * 24 - 5.3) * 3_600_000).toISOString(),
      people,
      muenster: Math.round(people * 0.56),
      koeln: Math.round(people * 0.37),
      nextNumber: people + 1,
      partners: Math.min(9, people),
    },
    figures: people > HEAD + TAIL ? [...all.slice(0, HEAD), ...all.slice(-TAIL)] : all,
  };
}
