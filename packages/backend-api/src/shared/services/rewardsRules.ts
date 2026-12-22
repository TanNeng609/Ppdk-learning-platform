/**
 * Reward calculation rules (stars from accuracy score).
 * Owner: Luqmaan Hyder Bhat (LHB)
 */
export function calculateRewardStars(accuracyScore: number): number {
  if (accuracyScore >= 85) return 3;
  if (accuracyScore >= 50) return 2;
  return 1;
}
