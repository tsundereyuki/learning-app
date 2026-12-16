import type { Verdict } from "@/api/types";
import { Icon, type IconName } from "@/components/ui/Icon";
import { Text } from "@/components/ui/Typography";
import { tokens } from "@/theme/tokens";
import { type AppTheme, useAppTheme } from "@/theme/useAppTheme";
import { useTranslation } from "react-i18next";
import { type StyleProp, StyleSheet, View, type ViewStyle } from "react-native";

const VERDICT_ICONS: Record<Verdict, IconName> = {
  correct: "check-circle",
  partially_correct: "alert-circle",
  incorrect: "close-circle",
};

function verdictColors(verdict: Verdict, { colors }: AppTheme) {
  switch (verdict) {
    case "correct":
      return {
        background: colors.successContainer,
        border: colors.success,
        text: colors.onSuccessContainer,
      };
    case "partially_correct":
      return {
        background: colors.warningContainer,
        border: colors.warning,
        text: colors.onWarningContainer,
      };
    default:
      return {
        background: colors.errorContainer,
        border: colors.error,
        text: colors.onErrorContainer,
      };
  }
}

interface QuizVerdictProps {
  verdict: Verdict;
  /** Explanation returned by the backend for the submitted answer. */
  explanation?: string | null;
  /** Explanation attached to the question itself. */
  questionExplanation?: string | null;
  style?: StyleProp<ViewStyle>;
}

/**
 * Feedback panel shown after a quiz answer has been graded
 * (contract 9.7 / "Quiz verdict display").
 */
export function QuizVerdict({
  verdict,
  explanation,
  questionExplanation,
  style,
}: QuizVerdictProps) {
  const palette = verdictColors(verdict, useAppTheme());
  const { t } = useTranslation();

  return (
    <View
      testID="quiz-verdict"
      accessibilityLiveRegion="polite"
      style={[
        styles.container,
        { backgroundColor: palette.background, borderColor: palette.border },
        style,
      ]}
    >
      <View style={styles.titleRow}>
        <Icon
          name={VERDICT_ICONS[verdict]}
          size="lg"
          color={palette.text}
          testID={`verdict-icon-${verdict}`}
        />
        <Text variant="subtitle" style={{ color: palette.text }}>
          {t(`enums.verdicts.${verdict}`)}
        </Text>
      </View>
      {explanation ? (
        <Text variant="body" style={{ color: palette.text }}>
          {explanation}
        </Text>
      ) : null}
      {questionExplanation ? (
        <View style={styles.section}>
          <Text variant="overline" style={{ color: palette.text }}>
            {t("study.explanation")}
          </Text>
          <Text variant="body" style={{ color: palette.text }}>
            {questionExplanation}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginTop: tokens.spacing.lg,
    padding: tokens.spacing.lg,
    borderRadius: tokens.radii.lg,
    borderWidth: 1,
    gap: tokens.spacing.sm,
  },
  titleRow: { flexDirection: "row", alignItems: "center", gap: tokens.spacing.sm },
  section: { gap: tokens.spacing.xxs, marginTop: tokens.spacing.xs },
});
