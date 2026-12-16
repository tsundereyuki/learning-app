import { Text } from "@/components/ui/Typography";
import { tokens } from "@/theme/tokens";
import { type AppTheme, useAppTheme } from "@/theme/useAppTheme";
import { useThemedStyles } from "@/theme/useThemedStyles";
import type React from "react";
import { StyleSheet, View } from "react-native";

/** Titled group of settings rendered as one card. */
export function SettingsSection({
  title,
  footer,
  children,
}: {
  title: string;
  footer?: string;
  children: React.ReactNode;
}) {
  const theme = useAppTheme();
  const styles = useThemedStyles(createStyles, theme);
  return (
    <View style={styles.section}>
      <Text variant="label" tone="muted" accessibilityRole="header" style={styles.title}>
        {title}
      </Text>
      <View style={styles.card}>{children}</View>
      {footer ? (
        <Text variant="caption" tone="muted" style={styles.footer}>
          {footer}
        </Text>
      ) : null}
    </View>
  );
}

/** Hairline between rows of a settings card. */
export function SettingsDivider() {
  const theme = useAppTheme();
  return (
    <View
      style={{
        height: StyleSheet.hairlineWidth,
        backgroundColor: theme.colors.outlineVariant,
        marginLeft: tokens.spacing.lg,
      }}
    />
  );
}

const createStyles = (theme: AppTheme) =>
  StyleSheet.create({
    section: { marginBottom: tokens.spacing["2xl"] },
    title: { marginBottom: tokens.spacing.sm, marginLeft: tokens.spacing.xs },
    card: {
      borderRadius: tokens.radii.lg,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: theme.colors.outlineVariant,
      backgroundColor: theme.colors.surface,
      overflow: "hidden",
    },
    footer: { marginTop: tokens.spacing.sm, marginHorizontal: tokens.spacing.xs },
  });
