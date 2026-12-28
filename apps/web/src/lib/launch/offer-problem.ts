import type { OfferType } from '@repo/shared';

export type OfferProblem = 'started' | 'expired' | 'soldOut';

/**
 * Warum es gerade keinen Platz gibt, oder `null`, wenn einer zu haben ist. Gleich wie in der App
 * (`unavailableReason`): Vorbei geht vor ausgebucht.
 */
export function offerProblem(offer: {
  type: OfferType;
  is_claimable: boolean;
  free_seats: number;
}): OfferProblem | null {
  if (!offer.is_claimable) return offer.type === 'einzeltermin' ? 'started' : 'expired';
  return offer.free_seats <= 0 ? 'soldOut' : null;
}
