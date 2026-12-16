import {
  Badge as RnrBadge,
  type BadgeProps as RnrBadgeProps,
} from "@/components/reusables/ui/badge";
import { Text } from "@/components/ui/Typography";
import { haptics } from "@/lib/haptics";
import { tokens } from "@/theme/tokens";
import { type AppTheme, useAppTheme } from "@/theme/useAppTheme";
import { Pressable, type StyleProp, StyleSheet, View, type ViewStyle } from "react-native";
import { Icon, type IconName } from "./Icon";

export type BadgeTone = "neutral" | "primary" | "success" | "warning" | "error" | "info";

/**
 * Badge colors. Neutral and primary badges follow the monochrome shadcn
 * palette; color only appears for status (success / warning / error).
 */
export function badgeColors(tone: BadgeTone, { colors }: AppTheme) {
  switch (tone) {
    case "primary":
      return { background: colors.primary, text: colors.onPrimary };
    case "success":
      return { background: colors.successContainer, text: colors.onSuccessContainer };
    case "warning":
      return { background: colors.warningContainer, text: colors.onWarningContainer };
    case "error":
      return { background: colors.errorContainer, text: colors.onErrorContainer };
    default:
      return { background: colors.secondaryContainer, text: colors.onSecondaryContainer };
  }
}

const RNR_BADGE: Record<BadgeTone, NonNullable<RnrBadgeProps["variant"]>> = {
  neutral: "secondary",
  info: "secondary",
  primary: "default",
  success: "outline",
  warning: "outline",
  error: "outline",
};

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
    <RnrBadge
      testID={testID}
      variant={RNR_BADGE[tone]}
      className="self-start border-transparent"
      style={[{ backgroundColor: palette.background }, style]}
    >
      {icon ? <Icon name={icon} size={12} color={palette.text} /> : null}
      <Text style={[styles.badgeText, { color: palette.text }]}>{label}</Text>
    </RnrBadge>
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
  const foreground = selected ? colors.onPrimary : colors.onSurface;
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
      className="active:opacity-70"
      style={[
        styles.chip,
        {
          backgroundColor: selected ? colors.primary : colors.surface,
          borderColor: selected ? colors.primary : colors.outlineVariant,
          opacity: disabled ? 0.5 : 1,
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
  badgeText: { fontSize: 12, lineHeight: 16, fontWeight: "500" },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: tokens.spacing.xs,
    minHeight: 32,
    paddingHorizontal: tokens.spacing.md,
    paddingVertical: tokens.spacing.xs,
    borderRadius: tokens.radii.md,
    borderWidth: 1,
  },
  chipText: { ...tokens.typography.bodySmall, fontWeight: "500" },
});
