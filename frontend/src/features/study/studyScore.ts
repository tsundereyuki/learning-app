import type { CardRating, Verdict } from "@/api/types";

export type VerdictTally = Record<Verdict, number>;
export type RatingTally = Record<CardRating, number>;

/**
 * Converts the session score of the API (a fraction 0..1, `null` for
 * flashcards or unfinished sessions) into a whole percentage.
 */
export function scoreToPercent(score: number | null | undefined): number | null {
  if (score === null || score === undefined || !Number.isFinite(score)) return null;
  const fraction = Math.min(1, Math.max(0, score));
  return Math.round(fraction * 100);
}

/** Same rule as the backend: correct = 1 point, partially correct = 0.5. */
export function computeScore(verdicts: Array<Verdict | null | undefined>, total: number): number {
  if (total <= 0) return 0;
  const points = verdicts.reduce(
    (sum, verdict) => sum + (verdict === "correct" ? 1 : verdict === "partially_correct" ? 0.5 : 0),
    0,
  );
  return Math.min(1, points / total);
}

export function tallyVerdicts(verdicts: Array<Verdict | null | undefined>): VerdictTally {
  const tally: VerdictTally = { correct: 0, partially_correct: 0, incorrect: 0 };
  for (const verdict of verdicts) {
    if (verdict) tally[verdict] += 1;
  }
  return tally;
}

export function tallyRatings(ratings: Array<CardRating | null | undefined>): RatingTally {
  const tally: RatingTally = { again: 0, hard: 0, good: 0, easy: 0 };
  for (const rating of ratings) {
    if (rating) tally[rating] += 1;
  }
  return tally;
}

export type ScoreTier = "high" | "mid" | "low";

export function scoreTier(percent: number): ScoreTier {
  if (percent >= 80) return "high";
  if (percent >= 50) return "mid";
  return "low";
}
