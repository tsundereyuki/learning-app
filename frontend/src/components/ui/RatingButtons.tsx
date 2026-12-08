import type { CardRating } from "@/api/types";
import { Text } from "@/components/ui/Typography";
import i18n from "@/i18n";
import { tokens } from "@/theme/tokens";
import { type AppTheme, useAppTheme } from "@/theme/useAppTheme";
import { type StyleProp, StyleSheet, TouchableOpacity, View, type ViewStyle } from "react-native";

const RATINGS: CardRating[] = ["again", "hard", "good", "easy"];

const RATING_LABEL_KEYS: Record<CardRating, string> = {
  again: "study.again",
  hard: "study.hard",
  good: "study.good",
  easy: "study.easy",
};

function ratingColors(
  rating: CardRating,
  { colors }: AppTheme,
): { background: string; border: string; text: string } {
  switch (rating) {
    case "again":
      return {
        background: colors.errorContainer,
        border: colors.error,
        text: colors.onErrorContainer,
      };
    case "hard":
      return {
        background: colors.warningContainer,
        border: colors.warning,
        text: colors.onWarningContainer,
      };
    case "good":
      return {
        background: colors.infoContainer,
        border: colors.info,
        text: colors.onInfoContainer,
      };
    case "easy":
      return {
        background: colors.successContainer,
        border: colors.success,
        text: colors.onSuccessContainer,
      };
  }
}

export function ratingLabel(rating: CardRating): string {
  return i18n.t(RATING_LABEL_KEYS[rating]);
}

interface RatingButtonsProps {
  onRate: (rating: CardRating) => void;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}

/**
 * The four self-assessment ratings of a flashcard (contract Section 9.6).
 */
export function RatingButtons({ onRate, disabled = false, style }: RatingButtonsProps) {
  const theme = useAppTheme();

  return (
    <View style={[styles.ratingRow, style]}>
      {RATINGS.map((rating) => {
        const colors = ratingColors(rating, theme);
        const label = ratingLabel(rating);
        return (
          <TouchableOpacity
            key={rating}
            style={[
              styles.ratingButton,
              { backgroundColor: colors.background, borderColor: colors.border },
            ]}
            onPress={() => onRate(rating)}
            activeOpacity={0.9}
            disabled={disabled}
            accessibilityRole="button"
            accessibilityLabel={label}
            accessibilityState={{ disabled }}
            testID={`rating-${rating}`}
          >
            <Text style={[styles.ratingText, { color: colors.text }]}>{label}</Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  ratingRow: {
    flexDirection: "row",
    gap: 8,
    paddingHorizontal: 20,
    paddingBottom: 30,
    justifyContent: "center",
  },
  ratingButton: {
    flex: 1,
    maxWidth: 80,
    paddingVertical: 12,
    borderRadius: tokens.radii.lg,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
  },
  ratingText: {
    fontSize: 13,
    fontWeight: "700",
  },
});
