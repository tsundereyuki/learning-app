import { Text } from "@/components/ui/Typography";
import { tokens } from "@/theme/tokens";
import { useAppTheme } from "@/theme/useAppTheme";
import type React from "react";
import { useContext } from "react";
import { useTranslation } from "react-i18next";
import { type StyleProp, StyleSheet, View, type ViewStyle } from "react-native";
import { SafeAreaInsetsContext } from "react-native-safe-area-context";
import { IconButton } from "./Buttons";

export interface ScreenHeaderProps {
  title: string;
  subtitle?: string | null;
  /** Shows a back button that calls this handler (e.g. `router.back`). */
  onBack?: () => void;
  /** Use a close (x) icon instead of the back arrow, e.g. for modals. */
  backIcon?: "back" | "close";
  /** Actions on the right, usually one or two IconButtons. */
  actions?: React.ReactNode;
  /** `large` puts a big title under the toolbar, `inline` keeps it in the toolbar. */
  size?: "large" | "inline";
  /** Pad the header with the top safe-area inset (when it is the first thing on screen). */
  safeArea?: boolean;
  style?: StyleProp<ViewStyle>;
}

/** The title bar of a screen. */
export function ScreenHeader({
  title,
  subtitle,
  onBack,
  backIcon = "back",
  actions,
  size = "large",
  safeArea = false,
  style,
}: ScreenHeaderProps) {
  const { colors } = useAppTheme();
  const { t } = useTranslation();
  const insets = useContext(SafeAreaInsetsContext);
  const hasToolbar = Boolean(onBack || actions || size === "inline");

  const backButton = onBack ? (
    <IconButton
      icon={backIcon === "close" ? "close" : "arrow-left"}
      onPress={onBack}
      accessibilityLabel={backIcon === "close" ? t("common.close") : t("ui.back")}
      testID="screen-header-back"
    />
  ) : null;

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: colors.background, paddingTop: safeArea ? (insets?.top ?? 0) : 0 },
        style,
      ]}
    >
      {hasToolbar ? (
        <View style={styles.toolbar}>
          <View style={styles.side}>{backButton}</View>
          {size === "inline" ? (
            <View style={styles.inlineTitle}>
              <Text variant="subtitle" accessibilityRole="header" numberOfLines={1}>
                {title}
              </Text>
              {subtitle ? (
                <Text variant="caption" tone="muted" numberOfLines={1}>
                  {subtitle}
                </Text>
              ) : null}
            </View>
          ) : (
            <View style={styles.spacer} />
          )}
          <View style={[styles.side, styles.actions]}>{actions}</View>
        </View>
      ) : null}
      {size === "large" ? (
        <View style={styles.largeTitle}>
          <Text variant="headline" accessibilityRole="header">
            {title}
          </Text>
          {subtitle ? (
            <Text variant="body" tone="muted">
              {subtitle}
            </Text>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { paddingHorizontal: tokens.spacing.sm },
  toolbar: {
    minHeight: 52,
    flexDirection: "row",
    alignItems: "center",
    gap: tokens.spacing.xs,
  },
  side: { minWidth: 44, flexDirection: "row", alignItems: "center" },
  actions: { justifyContent: "flex-end", gap: tokens.spacing.xs },
  inlineTitle: { flex: 1, alignItems: "center" },
  spacer: { flex: 1 },
  largeTitle: {
    paddingHorizontal: tokens.layout.screenPadding - tokens.spacing.sm,
    paddingTop: tokens.spacing.sm,
    paddingBottom: tokens.spacing.lg,
    gap: tokens.spacing.xs,
  },
});
