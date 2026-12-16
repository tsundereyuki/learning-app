import { Text } from "@/components/ui/Typography";
import { tokens } from "@/theme/tokens";
import { useAppTheme } from "@/theme/useAppTheme";
import { useTranslation } from "react-i18next";
import { ActivityIndicator, type StyleProp, StyleSheet, View, type ViewStyle } from "react-native";

interface LoadingStateProps {
  /** Text under the spinner. Defaults to the localized "Loading...". */
  label?: string;
  /** Fill the available space and center the spinner. */
  fullScreen?: boolean;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

/** A centered spinner with a label, for screens and sections that are loading. */
export function LoadingState({
  label,
  fullScreen = false,
  style,
  testID = "loading-state",
}: LoadingStateProps) {
  const { colors } = useAppTheme();
  const { t } = useTranslation();
  const text = label ?? t("common.loading");
  return (
    <View
      testID={testID}
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={text}
      accessibilityState={{ busy: true }}
      style={[styles.container, fullScreen && styles.fullScreen, style]}
    >
      <ActivityIndicator color={colors.primary} size="large" />
      <Text variant="bodySmall" tone="muted" style={styles.label}>
        {text}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    justifyContent: "center",
    padding: tokens.spacing["2xl"],
    gap: tokens.spacing.md,
  },
  fullScreen: { flex: 1 },
  label: { textAlign: "center" },
});
