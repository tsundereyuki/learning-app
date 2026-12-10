import { Text } from "@/components/ui/Typography";
import { haptics } from "@/lib/haptics";
import { tokens } from "@/theme/tokens";
import { type AppTheme, useAppTheme } from "@/theme/useAppTheme";
import { Pressable, type StyleProp, StyleSheet, View, type ViewStyle } from "react-native";
import { Icon, type IconName } from "./Icon";

export type BadgeTone = "neutral" | "primary" | "success" | "warning" | "error" | "info";

export function badgeColors(tone: BadgeTone, { colors }: AppTheme) {
  switch (tone) {
    case "primary":
      return { background: colors.primaryContainer, text: colors.onPrimaryContainer };
    case "success":
      return { background: colors.successContainer, text: colors.onSuccessContainer };
    case "warning":
      return { background: colors.warningContainer, text: colors.onWarningContainer };
    case "error":
      return { background: colors.errorContainer, text: colors.onErrorContainer };
    case "info":
      return { background: colors.infoContainer, text: colors.onInfoContainer };
    default:
      return { background: colors.surfaceVariant, text: colors.onSurfaceVariant };
  }
}

interface BadgeProps {
  label: string;
  tone?: BadgeTone;
  icon?: IconName;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

/** A small, non-interactive status label. */
export function Badge({ label, tone = "neutral", icon, style, testID }: BadgeProps) {
  const palette = badgeColors(tone, useAppTheme());
  return (
    <View testID={testID} style={[styles.badge, { backgroundColor: palette.background }, style]}>
      {icon ? <Icon name={icon} size={14} color={palette.text} /> : null}
      <Text style={[styles.badgeText, { color: palette.text }]}>{label}</Text>
    </View>
  );
}

interface ChipProps {
  label: string;
  onPress?: () => void;
  selected?: boolean;
  icon?: IconName;
  disabled?: boolean;
  accessibilityLabel?: string;
  accessibilityRole?: "button" | "link";
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

/** A compact, optionally selectable action (filters, suggestions, citations). */
export function Chip({
  label,
  onPress,
  selected = false,
  icon,
  disabled = false,
  accessibilityLabel,
  accessibilityRole = "button",
  style,
  testID,
}: ChipProps) {
  const { colors } = useAppTheme();
  const foreground = selected ? colors.onPrimaryContainer : colors.onSurfaceVariant;
  return (
    <Pressable
      testID={testID}
      accessibilityRole={accessibilityRole}
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ selected, disabled }}
      disabled={disabled || !onPress}
      onPress={() => {
        haptics.light();
        onPress?.();
      }}
      style={({ pressed }) => [
        styles.chip,
        {
          backgroundColor: selected ? colors.primaryContainer : colors.surface,
          borderColor: selected ? colors.primaryContainer : colors.outlineVariant,
          opacity: disabled ? 0.5 : pressed ? 0.8 : 1,
        },
        style,
      ]}
    >
      {icon ? <Icon name={icon} size={16} color={foreground} /> : null}
      <Text style={[styles.chipText, { color: foreground }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: tokens.spacing.xs,
    paddingHorizontal: tokens.spacing.sm,
    paddingVertical: tokens.spacing.xxs,
    borderRadius: tokens.radii.full,
  },
  badgeText: { ...tokens.typography.caption, fontWeight: "600" },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: tokens.spacing.xs,
    minHeight: 32,
    paddingHorizontal: tokens.spacing.md,
    paddingVertical: tokens.spacing.xs,
    borderRadius: tokens.radii.full,
    borderWidth: 1,
  },
  chipText: { ...tokens.typography.bodySmall, fontWeight: "500" },
});
