/** Daten-Hooks für Bewertungen (TanStack Query). */
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useAuth, userKeys } from '@/features/auth/auth-context';

import {
  createReview,
  fetchLocationRating,
  fetchLocationRatings,
  fetchLocationReviews,
  fetchMyReviews,
  reportReview,
  REVIEWS_PAGE_SIZE,
} from './api';
import { mergeReviewPages } from './review-logic';

export const reviewKeys = {
  all: ['reviews'] as const,
  location: (locationId: string) => [...reviewKeys.all, 'location', locationId] as const,
  rating: (locationId: string) => [...reviewKeys.all, 'rating', locationId] as const,
  ratings: (locationIds: readonly string[]) =>
    [...reviewKeys.all, 'ratings', ...locationIds] as const,
  mine: (userId: string) => [...userKeys.all, userId, 'reviews'] as const,
};

/** Bewertungen eines Orts als eine Liste, neueste zuerst. `fetchNextPage` lädt ältere dazu. */
export function useLocationReviews(locationId: string, options: { enabled?: boolean } = {}) {
  return useInfiniteQuery({
    queryKey: reviewKeys.location(locationId),
    queryFn: ({ pageParam }) => fetchLocationReviews(locationId, pageParam),
    initialPageParam: 0,
    getNextPageParam: (lastPage, pages) =>
      lastPage.length < REVIEWS_PAGE_SIZE ? undefined : pages.length * REVIEWS_PAGE_SIZE,
    select: ({ pages }) => mergeReviewPages(pages),
    enabled: (options.enabled ?? true) && locationId !== '',
  });
}

export function useLocationRating(locationId: string, options: { enabled?: boolean } = {}) {
  return useQuery({
    queryKey: reviewKeys.rating(locationId),
    queryFn: () => fetchLocationRating(locationId),
    enabled: (options.enabled ?? true) && locationId !== '',
  });
}

/** Bewertungen vieler Standorte als Map (`location_id` → Schnitt und Anzahl). */
export function useLocationRatings(locationIds: readonly string[]) {
  const ids = [...new Set(locationIds)].sort();
  return useQuery({
    queryKey: reviewKeys.ratings(ids),
    queryFn: async () => {
      const rows = await fetchLocationRatings(ids);
      return new Map(
        rows.map((row) => [
          row.location_id,
          { average: row.average_rating, count: row.review_count },
        ]),
      );
    },
    enabled: ids.length > 0,
    staleTime: 5 * 60_000,
  });
}

/** Eigene Bewertungen. Lädt nur, wenn jemand angemeldet ist. */
export function useMyReviews() {
  const { userId } = useAuth();
  return useQuery({
    queryKey: reviewKeys.mine(userId ?? 'anon'),
    queryFn: fetchMyReviews,
    enabled: userId !== null,
  });
}

/** Die eigene Bewertung eines Ortes, falls es eine gibt. */
export function useMyReviewForLocation(locationId: string) {
  const { data } = useMyReviews();
  return data?.find((review) => review.location_id === locationId) ?? null;
}

export function useCreateReview() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createReview,
    // Nicht auf das Nachladen warten: Danach gibt es das Sheet nicht mehr, und es könnte weder
    // den Erfolg melden noch sich schließen.
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: reviewKeys.all });
      void queryClient.invalidateQueries({ queryKey: userKeys.all });
    },
  });
}

/** Bewertung melden. Die Listen laden danach neu, ohne die gemeldete Bewertung. */
export function useReportReview() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: reportReview,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: reviewKeys.all }),
  });
}
