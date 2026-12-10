import { Text } from "@/components/ui/Typography";
import { tokens } from "@/theme/tokens";
import { type AppTheme, useAppTheme } from "@/theme/useAppTheme";
import { useTranslation } from "react-i18next";
import { type StyleProp, StyleSheet, View, type ViewStyle } from "react-native";
import { IconButton } from "./Buttons";
import { Icon, type IconName } from "./Icon";

export type BannerVariant = "info" | "success" | "warning" | "error" | "fixture";

interface BannerProps {
  message: string;
  /** Optional bold first line. */
  title?: string;
  variant?: BannerVariant;
  /** Overrides the variant's default icon. */
  icon?: IconName;
  /** Shows a dismiss button. */
  onDismiss?: () => void;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

const ICONS: Record<BannerVariant, IconName> = {
  info: "information-outline",
  success: "check-circle-outline",
  warning: "alert-outline",
  error: "alert-circle-outline",
  fixture: "flask-outline",
};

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
    case "success":
      return {
        bg: colors.successContainer,
        text: colors.onSuccessContainer,
        border: colors.success,
      };
    default:
      return {
        bg: colors.primaryContainer,
        text: colors.onPrimaryContainer,
        border: colors.primary,
      };
  }
}

/** An inline notice at the top of a screen or section. */
export function Banner({
  message,
  title,
  variant = "info",
  icon,
  onDismiss,
  style,
  testID,
}: BannerProps) {
  const colors = bannerColors(variant, useAppTheme());
  const { t } = useTranslation();

  return (
    <View
      testID={testID}
      accessible={!onDismiss}
      accessibilityRole="alert"
      style={[styles.container, { backgroundColor: colors.bg, borderColor: colors.border }, style]}
    >
      <Icon name={icon ?? ICONS[variant]} size="md" color={colors.text} style={styles.icon} />
      <View style={styles.body}>
        {title ? (
          <Text variant="label" style={{ color: colors.text }}>
            {title}
          </Text>
        ) : null}
        <Text variant="bodySmall" style={{ color: colors.text }}>
          {message}
        </Text>
      </View>
      {onDismiss ? (
        <IconButton
          icon="close"
          size={32}
          iconColor={colors.text}
          onPress={onDismiss}
          accessibilityLabel={t("ui.dismiss")}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingVertical: tokens.spacing.md,
    paddingHorizontal: tokens.spacing.md,
    borderRadius: tokens.radii.md,
    borderWidth: 1,
    flexDirection: "row",
    alignItems: "flex-start",
    gap: tokens.spacing.sm,
    marginVertical: tokens.spacing.xs,
  },
  icon: { marginTop: 1 },
  body: { flex: 1, gap: tokens.spacing.xxs },
});
