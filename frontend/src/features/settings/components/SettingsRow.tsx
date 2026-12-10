import { Text } from "@/components/ui/Typography";
import type { IconName } from "@/features/library/itemIcons";
import { tokens } from "@/theme/tokens";
import { type AppTheme, useAppTheme } from "@/theme/useAppTheme";
import { useThemedStyles } from "@/theme/useThemedStyles";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import type React from "react";
import { Pressable, StyleSheet, View } from "react-native";

interface SettingsRowProps {
  icon: IconName;
  title: string;
  description?: string;
  /** Text shown on the trailing edge (e.g. a version number). */
  value?: string;
  trailing?: React.ReactNode;
  onPress?: () => void;
  destructive?: boolean;
  disabled?: boolean;
  testID?: string;
}

export function SettingsRow({
  icon,
  title,
  description,
  value,
  trailing,
  onPress,
  destructive = false,
  disabled = false,
  testID,
}: SettingsRowProps) {
  const theme = useAppTheme();
  const styles = useThemedStyles(createStyles, theme);
  const iconColor = destructive ? theme.colors.error : theme.colors.onSurfaceVariant;

  const content = (
    <>
      <View style={[styles.icon, destructive && styles.iconDestructive]}>
        <MaterialCommunityIcons name={icon} size={tokens.iconSize.md} color={iconColor} />
      </View>
      <View style={styles.body}>
        <Text variant="bodyStrong" tone={destructive ? "error" : "default"}>
          {title}
        </Text>
        {description ? (
          <Text variant="caption" tone="muted">
            {description}
          </Text>
        ) : null}
      </View>
      {value ? (
        <Text variant="bodySmall" tone="muted">
          {value}
        </Text>
      ) : null}
      {trailing}
      {onPress && !trailing ? (
        <MaterialCommunityIcons
          name="chevron-right"
          size={tokens.iconSize.md}
          color={theme.colors.outline}
        />
      ) : null}
    </>
  );

  if (!onPress) {
    return (
      <View style={styles.row} accessible testID={testID}>
        {content}
      </View>
    );
  }
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityHint={description}
      accessibilityState={{ disabled }}
      testID={testID}
      android_ripple={{ color: theme.colors.surfaceVariant }}
      style={({ pressed }) => [styles.row, pressed && styles.pressed, disabled && styles.disabled]}
    >
      {content}
    </Pressable>
  );
}

const createStyles = (theme: AppTheme) =>
  StyleSheet.create({
    row: {
      flexDirection: "row",
      alignItems: "center",
      gap: tokens.spacing.md,
      minHeight: 56,
      paddingHorizontal: tokens.spacing.lg,
      paddingVertical: tokens.spacing.md,
    },
    pressed: { backgroundColor: theme.colors.surfaceVariant },
    disabled: { opacity: 0.5 },
    icon: {
      width: 32,
      height: 32,
      borderRadius: tokens.radii.sm,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: theme.colors.surfaceVariant,
    },
    iconDestructive: { backgroundColor: theme.colors.errorContainer },
    body: { flex: 1, minWidth: 0, gap: tokens.spacing.xxs },
  });
