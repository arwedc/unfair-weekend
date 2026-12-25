'use client';

import { useRouter } from 'next/navigation';
import { createContext, use, useOptimistic, useRef, useTransition, type ReactNode } from 'react';
import { Select } from '@/components/ui';
import { useT } from '@/lib/i18n/context';
import {
  REVIEW_PERIOD_DAYS,
  REVIEW_SORTS,
  reviewsHref,
  type ReviewFilters,
} from '@/lib/reviews/filters';
import { useEarlyInput } from '@/lib/use-early-input';

/**
 * Sortierung und Zeitraum der Bewertungsliste.
 *
 * Eine Auswahl wechselt sofort die URL (ohne Neuladen der Seite). Bis die neuen Daten da
 * sind, bleibt die alte Liste stehen und wird über <ReviewsPending> leicht ausgegraut.
 * Neue Auswahlfelder kommen hier dazu und rufen `navigate({ … })` auf.
 */

interface ReviewsNavigation {
  filters: ReviewFilters;
  isPending: boolean;
  navigate: (changes: Partial<ReviewFilters>) => void;
}

const ReviewsNavigationContext = createContext<ReviewsNavigation | null>(null);

function useReviewsNavigation(): ReviewsNavigation {
  const value = use(ReviewsNavigationContext);
  if (!value) throw new Error('ReviewsNavigationProvider fehlt.');
  return value;
}

export function ReviewsNavigationProvider({
  filters,
  children,
}: {
  filters: ReviewFilters;
  children: ReactNode;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  // Zeigt die neue Auswahl sofort an, bis der Server die passende Seite geliefert hat.
  const [optimistic, setOptimistic] = useOptimistic(filters);

  const navigate = (changes: Partial<ReviewFilters>) => {
    const next: ReviewFilters = { ...optimistic, page: 1, ...changes };
    startTransition(() => {
      setOptimistic(next);
      router.push(reviewsHref(next), { scroll: false });
    });
  };

  return (
    <ReviewsNavigationContext value={{ filters: optimistic, isPending, navigate }}>
      {children}
    </ReviewsNavigationContext>
  );
}

/** Graut den Inhalt aus, solange eine neue Auswahl lädt. */
export function ReviewsPending({ children }: { children: ReactNode }) {
  const { isPending } = useReviewsNavigation();
  return (
    <div
      aria-busy={isPending}
      className={`transition-opacity duration-150 ${isPending ? 'opacity-50' : ''}`}
    >
      {children}
    </div>
  );
}

export function ReviewListOptions() {
  const { t } = useT();
  const r = t.reviews;
  const { filters, navigate } = useReviewsNavigation();
  const ref = useRef<HTMLDivElement>(null);
  useEarlyInput(ref);

  return (
    <div
      ref={ref}
      role="group"
      aria-label={r.listOptions}
      className="grid grid-cols-2 gap-2.5 max-sm:w-full sm:flex"
    >
      <label>
        <span className="sr-only">{r.sortLabel}</span>
        <Select
          value={filters.sort}
          onChange={(event) => {
            const sort = REVIEW_SORTS.find((value) => value === event.target.value);
            if (sort) navigate({ sort });
          }}
        >
          {REVIEW_SORTS.map((sort) => (
            <option key={sort} value={sort}>
              {r.sortOptions[sort]}
            </option>
          ))}
        </Select>
      </label>
      <label>
        <span className="sr-only">{r.periodLabel}</span>
        <Select
          value={filters.period ?? ''}
          onChange={(event) => {
            const period = REVIEW_PERIOD_DAYS.find((days) => String(days) === event.target.value);
            navigate({ period });
          }}
        >
          <option value="">{r.periodAll}</option>
          {REVIEW_PERIOD_DAYS.map((days) => (
            <option key={days} value={days}>
              {r.periodOption(days)}
            </option>
          ))}
        </Select>
      </label>
    </div>
  );
}
