import { Text } from "@/components/ui/Typography";
import { tokens } from "@/theme/tokens";
import { type AppTheme, useAppTheme } from "@/theme/useAppTheme";
import { type StyleProp, StyleSheet, View, type ViewStyle } from "react-native";

export type BannerVariant = "info" | "warning" | "error" | "fixture";

interface BannerProps {
  message: string;
  variant?: BannerVariant;
  style?: StyleProp<ViewStyle>;
}

function bannerColors(variant: BannerVariant, { colors }: AppTheme) {
  switch (variant) {
    case "fixture":
    case "warning":
      return {
        bg: colors.warningContainer,
        text: colors.onWarningContainer,
        border: colors.warning,
      };
    case "error":
      return { bg: colors.errorContainer, text: colors.onErrorContainer, border: colors.error };
    default:
      return {
        bg: colors.primaryContainer,
        text: colors.onPrimaryContainer,
        border: colors.primary,
      };
  }
}

export function Banner({ message, variant = "info", style }: BannerProps) {
  const colors = bannerColors(variant, useAppTheme());

  return (
    <View
      accessible
      accessibilityRole="alert"
      style={[styles.container, { backgroundColor: colors.bg, borderColor: colors.border }, style]}
    >
      <Text style={[styles.text, { color: colors.text }]}>{message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: tokens.radii.md,
    borderWidth: 1,
    flexDirection: "row",
    alignItems: "center",
    marginVertical: 6,
  },
  text: {
    fontSize: 14,
    fontWeight: "500",
    lineHeight: 20,
    flex: 1,
  },
});
