import type { CardRating, Verdict } from "@/api/types";
import i18n from "@/i18n";
import type { AppTheme } from "@/theme/useAppTheme";
import type { StatTile } from "./components/StatTiles";
import type { RatingTally, VerdictTally } from "./studyScore";

export const VERDICTS: Verdict[] = ["correct", "partially_correct", "incorrect"];
export const CARD_RATINGS: CardRating[] = ["again", "hard", "good", "easy"];

export function verdictColor(verdict: Verdict, { colors }: AppTheme): string {
  switch (verdict) {
    case "correct":
      return colors.success;
    case "partially_correct":
      return colors.warning;
    default:
      return colors.error;
  }
}

export function ratingColor(rating: CardRating, { colors }: AppTheme): string {
  switch (rating) {
    case "again":
      return colors.error;
    case "hard":
      return colors.warning;
    case "good":
      return colors.info;
    default:
      return colors.success;
  }
}

export function verdictTiles(theme: AppTheme, tally: VerdictTally): StatTile[] {
  return VERDICTS.map((verdict) => ({
    key: verdict,
    label: i18n.t(`enums.verdicts.${verdict}`),
    value: tally[verdict],
    color: verdictColor(verdict, theme),
  }));
}

export function ratingTiles(theme: AppTheme, tally: RatingTally): StatTile[] {
  return CARD_RATINGS.map((rating) => ({
    key: rating,
    label: i18n.t(`enums.cardRatings.${rating}`),
    value: tally[rating],
    color: ratingColor(rating, theme),
  }));
}
