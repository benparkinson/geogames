/** The comparison is shown only from this many finished games. */
export const MIN_PLAYERS = 3;

/** Must stay in step with DailyScoreStore.bucket on the backend: tenths of maxScore, 10 = a perfect score. */
export function scoreBucket(score: number, maxScore: number): number {
  return Math.min(10, Math.floor((score * 10) / maxScore));
}

/**
 * The player's estimated rank as a share of all players, rounded up: everyone in the bands above, the player, and
 * the others in the player's band taken to be spread evenly through it, so a score 70% of the way up its band has
 * 30% of them above it (no one is above a perfect score). Only the band counts are known, so it is an estimate.
 * Always between 1 and 100, even if the counts are inconsistent.
 */
export function topPercent(buckets: number[], score: number, maxScore: number, players: number): number {
  const bucket = scoreBucket(score, maxScore);
  const above = buckets.slice(bucket + 1).reduce((a, b) => a + b, 0);
  const others = Math.max(0, buckets[bucket] - 1);
  // The share of the band above the score, times maxScore, so the sum stays in integers and rounds exactly.
  const bandAbove = bucket === 10 ? 0 : (bucket + 1) * maxScore - 10 * score;
  const rankTimesMax = (above + 1) * maxScore + others * bandAbove;
  return Math.min(100, Math.max(1, Math.ceil((100 * rankTimesMax) / (maxScore * players))));
}
