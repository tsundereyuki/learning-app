import { localizeError } from "@/api/errors";
import { Text } from "@/components/ui/Typography";
import { tokens } from "@/theme/tokens";
import { useAppTheme } from "@/theme/useAppTheme";
import { useTranslation } from "react-i18next";
import { type StyleProp, StyleSheet, View, type ViewStyle } from "react-native";
import { SecondaryButton } from "./Buttons";
import { Icon, type IconName } from "./Icon";

interface ErrorStateProps {
  error: unknown;
  onRetry?: () => void;
  style?: StyleProp<ViewStyle>;
  /** Overrides the localized message derived from `error`. */
  message?: string;
  /** Overrides the default "Something went wrong" title. */
  title?: string;
  /** `card` (default) is a bordered block; `inline` is a compact row for forms. */
  variant?: "card" | "inline";
  icon?: IconName;
  testID?: string;
}

/** Explains a failure in plain language and offers a retry when possible. */
export function ErrorState({
  error,
  onRetry,
  style,
  message,
  title,
  variant = "card",
  icon = "alert-circle-outline",
  testID = "error-state",
}: ErrorStateProps) {
  const { colors } = useAppTheme();
  const { t } = useTranslation();
  const text = message || localizeError(error);

  if (variant === "inline") {
    return (
      <View
        testID={testID}
        accessible
        accessibilityRole="alert"
        style={[styles.inline, { backgroundColor: colors.errorContainer }, style]}
      >
        <Icon name={icon} size="md" color={colors.onErrorContainer} />
        <Text variant="bodySmall" style={[styles.inlineText, { color: colors.onErrorContainer }]}>
          {text}
        </Text>
        {onRetry ? <SecondaryButton label={t("common.retry")} onPress={onRetry} size="sm" /> : null}
      </View>
    );
  }

  return (
    <View
      testID={testID}
      accessibilityRole="alert"
      style={[
        styles.card,
        { backgroundColor: colors.surface, borderColor: colors.outlineVariant },
        style,
      ]}
    >
      <View style={[styles.iconCircle, { backgroundColor: colors.errorContainer }]}>
        <Icon name={icon} size="lg" color={colors.error} />
      </View>
      <Text variant="subtitle" style={styles.center}>
        {title ?? t("ui.errorTitle")}
      </Text>
      <Text variant="bodySmall" tone="muted" style={styles.center}>
        {text}
      </Text>
      {onRetry ? (
        <SecondaryButton
          label={t("common.retry")}
          onPress={onRetry}
          icon="refresh"
          style={styles.retry}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: tokens.spacing["2xl"],
    borderRadius: tokens.radii.lg,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    marginVertical: tokens.spacing.md,
    gap: tokens.spacing.sm,
  },
  iconCircle: {
    width: 48,
    height: 48,
    borderRadius: tokens.radii.full,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: tokens.spacing.xs,
  },
  center: { textAlign: "center" },
  retry: { minWidth: 160, marginTop: tokens.spacing.sm },
  inline: {
    flexDirection: "row",
    alignItems: "center",
    gap: tokens.spacing.sm,
    padding: tokens.spacing.md,
    borderRadius: tokens.radii.md,
    marginVertical: tokens.spacing.sm,
  },
  inlineText: { flex: 1 },
});
