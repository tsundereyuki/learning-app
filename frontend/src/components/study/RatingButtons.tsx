import type { CardRating } from "@/api/types";
import { Icon, type IconName } from "@/components/ui/Icon";
import { Text } from "@/components/ui/Typography";
import i18n from "@/i18n";
import { haptics } from "@/lib/haptics";
import { tokens } from "@/theme/tokens";
import { type AppTheme, useAppTheme } from "@/theme/useAppTheme";
import { Pressable, type StyleProp, StyleSheet, View, type ViewStyle } from "react-native";

const RATINGS: CardRating[] = ["again", "hard", "good", "easy"];

const RATING_LABEL_KEYS: Record<CardRating, string> = {
  again: "study.again",
  hard: "study.hard",
  good: "study.good",
  easy: "study.easy",
};

const RATING_ICONS: Record<CardRating, IconName> = {
  again: "restore",
  hard: "speedometer-slow",
  good: "check",
  easy: "check-all",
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
          <Pressable
            key={rating}
            style={({ pressed }) => [
              styles.ratingButton,
              {
                backgroundColor: colors.background,
                borderColor: colors.border,
                opacity: disabled ? 0.5 : pressed ? 0.8 : 1,
              },
            ]}
            onPress={() => {
              if (disabled) return;
              haptics.light();
              onRate(rating);
            }}
            disabled={disabled}
            accessibilityRole="button"
            accessibilityLabel={label}
            accessibilityState={{ disabled }}
            testID={`rating-${rating}`}
          >
            <Icon name={RATING_ICONS[rating]} size="md" color={colors.text} />
            <Text variant="label" numberOfLines={1} style={{ color: colors.text }}>
              {label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  ratingRow: {
    flexDirection: "row",
    gap: tokens.spacing.sm,
    paddingHorizontal: tokens.layout.screenPadding,
    paddingBottom: tokens.spacing["2xl"],
    justifyContent: "center",
  },
  ratingButton: {
    flex: 1,
    maxWidth: 120,
    minHeight: 64,
    paddingVertical: tokens.spacing.sm,
    paddingHorizontal: tokens.spacing.xs,
    borderRadius: tokens.radii.md,
    alignItems: "center",
    justifyContent: "center",
    gap: tokens.spacing.xxs,
    borderWidth: 1,
  },
});
