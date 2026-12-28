import { describe, expect, it } from 'vitest';
import { offerProblem } from './offer-problem';

describe('offerProblem', () => {
  it.each([
    ['einzeltermin', true, 3, null],
    ['einzeltermin', true, 0, 'soldOut'],
    ['einzeltermin', false, 3, 'started'],
    ['einzeltermin', false, 0, 'started'],
    ['zeitraum', false, 2, 'expired'],
  ] as const)('%s, buchbar: %s, frei: %i → %s', (type, is_claimable, free_seats, problem) => {
    expect(offerProblem({ type, is_claimable, free_seats })).toBe(problem);
  });
});
