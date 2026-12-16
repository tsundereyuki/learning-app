import type { StudySessionAnswer } from "@/api/endpoints/study";
import type { FlashcardItem, QuizQuestion } from "@/api/types";
import { Text } from "@/components/ui/Typography";
import i18n from "@/i18n";
import { tokens } from "@/theme/tokens";
import { type AppTheme, useAppTheme } from "@/theme/useAppTheme";
import { useThemedStyles } from "@/theme/useThemedStyles";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { StyleSheet, View } from "react-native";
import { ratingColor, verdictColor } from "../studyDisplay";

interface AnswerReviewItemProps {
  index: number;
  answer: StudySessionAnswer;
  /** The quiz question or flashcard this answer belongs to, when still available. */
  question?: QuizQuestion;
  card?: FlashcardItem;
}

const VERDICT_ICONS = {
  correct: "check-circle",
  partially_correct: "alert-circle",
  incorrect: "close-circle",
} as const;

/** One reviewed item of a finished session. */
export function AnswerReviewItem({ index, answer, question, card }: AnswerReviewItemProps) {
  const theme = useAppTheme();
  const styles = useThemedStyles(createStyles, theme);
  const prompt = question?.prompt ?? card?.front ?? i18n.t("study.itemUnavailable");
  const correctChoice = question?.choices?.find((c) => c.id === question.correctChoiceId);
  const correctText = correctChoice?.text ?? question?.modelAnswer ?? null;

  return (
    <View style={styles.card} testID={`review-item-${answer.itemId}`}>
      <View style={styles.header}>
        <Text style={styles.index}>{index + 1}</Text>
        {answer.verdict ? (
          <View style={styles.badge}>
            <MaterialCommunityIcons
              name={VERDICT_ICONS[answer.verdict]}
              size={16}
              color={verdictColor(answer.verdict, theme)}
            />
            <Text style={styles.badgeText}>{i18n.t(`enums.verdicts.${answer.verdict}`)}</Text>
          </View>
        ) : answer.rating ? (
          <View style={styles.badge}>
            <View style={[styles.dot, { backgroundColor: ratingColor(answer.rating, theme) }]} />
            <Text style={styles.badgeText}>{i18n.t(`enums.cardRatings.${answer.rating}`)}</Text>
          </View>
        ) : null}
      </View>
      <Text style={styles.prompt}>{prompt}</Text>
      {card ? <Text style={styles.secondary}>{card.back}</Text> : null}
      {question && answer.verdict !== "correct" && correctText ? (
        <View style={styles.correctBlock}>
          <Text style={styles.correctLabel}>{i18n.t("study.correctAnswerLabel")}</Text>
          <Text style={styles.correctText}>{correctText}</Text>
        </View>
      ) : null}
      {question?.explanation && answer.verdict !== "correct" ? (
        <Text style={styles.secondary}>{question.explanation}</Text>
      ) : null}
    </View>
  );
}

const createStyles = (theme: AppTheme) =>
  StyleSheet.create({
    card: {
      padding: 16,
      borderRadius: tokens.radii.lg,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: theme.colors.outlineVariant,
      backgroundColor: theme.colors.surface,
      marginBottom: 10,
      gap: 8,
    },
    header: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
    },
    index: {
      fontSize: 12,
      fontWeight: "700",
      color: theme.colors.onSurfaceVariant,
    },
    badge: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderRadius: tokens.radii.full,
      backgroundColor: theme.colors.surfaceVariant,
    },
    dot: {
      width: 8,
      height: 8,
      borderRadius: 4,
    },
    badgeText: {
      fontSize: 12,
      fontWeight: "600",
      color: theme.colors.onSurface,
    },
    prompt: {
      fontSize: 15,
      lineHeight: 22,
      fontWeight: "600",
      color: theme.colors.onSurface,
    },
    secondary: {
      fontSize: 14,
      lineHeight: 21,
      color: theme.colors.onSurfaceVariant,
    },
    correctBlock: {
      padding: 10,
      borderRadius: tokens.radii.md,
      backgroundColor: theme.colors.successContainer,
    },
    correctLabel: {
      fontSize: 12,
      fontWeight: "700",
      color: theme.colors.onSuccessContainer,
      marginBottom: 2,
    },
    correctText: {
      fontSize: 14,
      lineHeight: 21,
      color: theme.colors.onSuccessContainer,
    },
  });
