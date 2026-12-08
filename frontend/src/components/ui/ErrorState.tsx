import { localizeError } from "@/api/errors";
import { Text } from "@/components/ui/Typography";
import i18n from "@/i18n";
import { tokens } from "@/theme/tokens";
import { useAppTheme } from "@/theme/useAppTheme";
import { type StyleProp, StyleSheet, View, type ViewStyle } from "react-native";
import { PrimaryButton } from "./Buttons";

interface ErrorStateProps {
  error: unknown;
  onRetry?: () => void;
  style?: StyleProp<ViewStyle>;
  /** Overrides the localized message derived from `error`. */
  message?: string;
}

export function ErrorState({ error, onRetry, style, message }: ErrorStateProps) {
  const { colors } = useAppTheme();

  return (
    <View
      accessible
      accessibilityRole="alert"
      style={[
        styles.container,
        { backgroundColor: colors.surface, borderColor: colors.outlineVariant },
        style,
      ]}
    >
      <View style={[styles.iconCircle, { backgroundColor: colors.errorContainer }]}>
        <Text style={[styles.exclamation, { color: colors.error }]}>!</Text>
      </View>
      <Text style={[styles.title, { color: colors.onSurface }]}>{i18n.t("common.error")}</Text>
      <Text style={[styles.message, { color: colors.onSurfaceVariant }]}>
        {message || localizeError(error)}
      </Text>
      {onRetry ? (
        <PrimaryButton
          label={i18n.t("common.retry")}
          onPress={onRetry}
          style={styles.retryButton}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 24,
    borderRadius: tokens.radii.xl,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    marginVertical: 12,
  },
  iconCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
  },
  exclamation: {
    fontSize: 28,
    fontWeight: "700",
  },
  title: {
    fontSize: 18,
    fontWeight: "700",
    marginBottom: 8,
  },
  message: {
    fontSize: 14,
    lineHeight: 22,
    textAlign: "center",
    marginBottom: 16,
  },
  retryButton: {
    minWidth: 140,
  },
});
