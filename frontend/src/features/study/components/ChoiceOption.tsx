import { Text } from "@/components/ui/Typography";
import i18n from "@/i18n";
import { tokens } from "@/theme/tokens";
import { type AppTheme, useAppTheme } from "@/theme/useAppTheme";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { StyleSheet, TouchableOpacity, View } from "react-native";

/**
 * - idle: not chosen, no feedback yet
 * - selected: chosen, waiting for submit
 * - correct: the right answer (after grading)
 * - incorrect: the student's wrong pick (after grading)
 * - dimmed: any other choice after grading
 */
export type ChoiceState = "idle" | "selected" | "correct" | "incorrect" | "dimmed";

interface ChoiceOptionProps {
  letter: string;
  text: string;
  state: ChoiceState;
  disabled: boolean;
  onPress: () => void;
  testID?: string;
}

function palette(state: ChoiceState, { colors }: AppTheme) {
  switch (state) {
    case "selected":
      return {
        bg: colors.primaryContainer,
        border: colors.primary,
        text: colors.onPrimaryContainer,
        badgeBg: colors.primary,
        badgeText: colors.onPrimary,
      };
    case "correct":
      return {
        bg: colors.successContainer,
        border: colors.success,
        text: colors.onSuccessContainer,
        badgeBg: colors.success,
        badgeText: colors.onSuccess,
      };
    case "incorrect":
      return {
        bg: colors.errorContainer,
        border: colors.error,
        text: colors.onErrorContainer,
        badgeBg: colors.error,
        badgeText: colors.onError,
      };
    default:
      return {
        bg: colors.surface,
        border: colors.outlineVariant,
        text: colors.onSurface,
        badgeBg: colors.surfaceVariant,
        badgeText: colors.onSurfaceVariant,
      };
  }
}

export function ChoiceOption({
  letter,
  text,
  state,
  disabled,
  onPress,
  testID,
}: ChoiceOptionProps) {
  const theme = useAppTheme();
  const colors = palette(state, theme);
  const statusLabel =
    state === "correct"
      ? i18n.t("study.correctAnswerLabel")
      : state === "incorrect"
        ? i18n.t("study.yourAnswer")
        : null;

  return (
    <TouchableOpacity
      accessibilityRole="radio"
      accessibilityState={{ selected: state === "selected", disabled }}
      accessibilityLabel={statusLabel ? `${letter}. ${text}, ${statusLabel}` : `${letter}. ${text}`}
      activeOpacity={0.85}
      disabled={disabled}
      onPress={onPress}
      style={[
        styles.container,
        { backgroundColor: colors.bg, borderColor: colors.border },
        state === "dimmed" && styles.dimmed,
      ]}
      testID={testID}
    >
      <View style={[styles.badge, { backgroundColor: colors.badgeBg }]}>
        <Text style={[styles.badgeText, { color: colors.badgeText }]}>{letter}</Text>
      </View>
      <Text style={[styles.text, { color: colors.text }]}>{text}</Text>
      {state === "correct" ? (
        <MaterialCommunityIcons name="check-circle" size={22} color={theme.colors.success} />
      ) : state === "incorrect" ? (
        <MaterialCommunityIcons name="close-circle" size={22} color={theme.colors.error} />
      ) : null}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    minHeight: 56,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: tokens.radii.lg,
    borderWidth: 1.5,
    marginBottom: 10,
  },
  dimmed: {
    opacity: 0.6,
  },
  badge: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
  },
  badgeText: {
    fontSize: 14,
    fontWeight: "700",
  },
  text: {
    flex: 1,
    fontSize: 16,
    lineHeight: 23,
  },
});
