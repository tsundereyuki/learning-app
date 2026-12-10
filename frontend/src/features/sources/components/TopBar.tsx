import { Text } from "@/components/ui/Typography";
import { tokens } from "@/theme/tokens";
import { type AppTheme, useAppTheme } from "@/theme/useAppTheme";
import { useThemedStyles } from "@/theme/useThemedStyles";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import type { ReactNode } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import type { IconName } from "../sourceDisplay";

interface TopBarAction {
  icon: IconName;
  accessibilityLabel: string;
  onPress: () => void;
  disabled?: boolean;
  tone?: "default" | "danger";
}

interface TopBarProps {
  title?: string;
  subtitle?: string;
  leading?: TopBarAction;
  trailing?: TopBarAction;
  /** Rendered instead of the trailing action when given. */
  trailingSlot?: ReactNode;
  bordered?: boolean;
}

/** Header row used by the source, import and capture-review screens. */
export function TopBar({
  title,
  subtitle,
  leading,
  trailing,
  trailingSlot,
  bordered,
}: TopBarProps) {
  const theme = useAppTheme();
  const styles = useThemedStyles(createStyles, theme);

  return (
    <View style={[styles.container, bordered && styles.bordered]}>
      <View style={styles.side}>{leading ? <TopBarButton {...leading} /> : null}</View>
      <View style={styles.titleBlock}>
        {title ? (
          <Text style={styles.title} numberOfLines={1} accessibilityRole="header">
            {title}
          </Text>
        ) : null}
        {subtitle ? (
          <Text style={styles.subtitle} numberOfLines={1}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      <View style={[styles.side, styles.sideEnd]}>
        {trailingSlot ?? (trailing ? <TopBarButton {...trailing} /> : null)}
      </View>
    </View>
  );
}

function TopBarButton({ icon, accessibilityLabel, onPress, disabled, tone }: TopBarAction) {
  const theme = useAppTheme();
  const styles = useThemedStyles(createStyles, theme);
  const color = tone === "danger" ? theme.colors.error : theme.colors.onSurface;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled: Boolean(disabled) }}
      disabled={disabled}
      onPress={onPress}
      hitSlop={tokens.spacing.xs}
      style={({ pressed }) => [
        styles.button,
        pressed && styles.buttonPressed,
        disabled && styles.buttonDisabled,
      ]}
    >
      <MaterialCommunityIcons name={icon} size={tokens.iconSize.lg} color={color} />
    </Pressable>
  );
}

const createStyles = (theme: AppTheme) =>
  StyleSheet.create({
    container: {
      flexDirection: "row",
      alignItems: "center",
      minHeight: 56,
      paddingHorizontal: tokens.spacing.md,
      gap: tokens.spacing.sm,
    },
    bordered: {
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: theme.colors.outlineVariant,
    },
    side: {
      width: tokens.layout.minTouchTarget,
      alignItems: "flex-start",
    },
    sideEnd: {
      alignItems: "flex-end",
    },
    titleBlock: {
      flex: 1,
      alignItems: "center",
    },
    title: {
      ...tokens.typography.subtitle,
      color: theme.colors.onSurface,
    },
    subtitle: {
      ...tokens.typography.caption,
      color: theme.colors.onSurfaceVariant,
    },
    button: {
      width: tokens.layout.minTouchTarget,
      height: tokens.layout.minTouchTarget,
      borderRadius: tokens.radii.full,
      alignItems: "center",
      justifyContent: "center",
    },
    buttonPressed: {
      backgroundColor: theme.colors.surfaceVariant,
    },
    buttonDisabled: {
      opacity: 0.4,
    },
  });
