import { Text } from "@/components/ui/Typography";
import { haptics } from "@/lib/haptics";
import { tokens } from "@/theme/tokens";
import { type AppTheme, useAppTheme } from "@/theme/useAppTheme";
import type React from "react";
import {
  ActivityIndicator,
  Pressable,
  type StyleProp,
  StyleSheet,
  type TextStyle,
  View,
  type ViewStyle,
} from "react-native";
import { Icon, type IconName, isIconName } from "./Icon";

export type ButtonVariant = "primary" | "secondary" | "tonal" | "ghost" | "destructive";
export type ButtonSize = "sm" | "md" | "lg";

export interface ButtonProps {
  label: string;
  onPress: () => void | Promise<void>;
  loading?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
  accessibilityLabel?: string;
  accessibilityHint?: string;
  /** An icon name from the icon set, or any element, shown before the label. */
  icon?: IconName | React.ReactNode;
  /** Icon shown after the label (e.g. a chevron). */
  trailingIcon?: IconName;
  testID?: string;
  size?: ButtonSize;
  /** Stretch to the width of the parent. */
  fullWidth?: boolean;
}

export interface IconButtonProps
  extends Omit<
    ButtonProps,
    "label" | "textStyle" | "icon" | "trailingIcon" | "size" | "fullWidth"
  > {
  /** An icon name from the icon set, or any element. */
  icon: IconName | React.ReactNode;
  size?: number;
  /** `plain` (default) has no fill, `tonal` a subtle fill, `filled` the primary color. */
  variant?: "plain" | "tonal" | "filled";
  /** Color of a named icon; defaults to a color matching the variant. */
  iconColor?: string;
}

const HEIGHTS: Record<ButtonSize, number> = { sm: 36, md: tokens.layout.controlHeight, lg: 56 };
const PADDING: Record<ButtonSize, number> = {
  sm: tokens.spacing.md,
  md: tokens.spacing.xl,
  lg: tokens.spacing["2xl"],
};
const FONT_SIZE: Record<ButtonSize, number> = { sm: 14, md: 16, lg: 17 };

function variantColors(variant: ButtonVariant, disabled: boolean, { colors }: AppTheme) {
  if (disabled) {
    const filled = variant === "primary" || variant === "tonal" || variant === "destructive";
    return {
      background: filled ? colors.surfaceVariant : "transparent",
      border: variant === "secondary" ? colors.outlineVariant : "transparent",
      text: colors.outline,
    };
  }
  switch (variant) {
    case "primary":
      return { background: colors.primary, border: "transparent", text: colors.onPrimary };
    case "secondary":
      return { background: "transparent", border: colors.outline, text: colors.primary };
    case "tonal":
      return {
        background: colors.primaryContainer,
        border: "transparent",
        text: colors.onPrimaryContainer,
      };
    case "ghost":
      return { background: "transparent", border: "transparent", text: colors.primary };
    case "destructive":
      return { background: colors.error, border: "transparent", text: colors.onError };
  }
}

/** Runs a press handler without leaking an unhandled promise rejection. */
function runPress(onPress: () => void | Promise<void>) {
  haptics.light();
  const result = onPress();
  if (result && typeof (result as Promise<void>).catch === "function") {
    // The caller owns error reporting; an async handler must never crash the app.
    (result as Promise<void>).catch((error: unknown) => {
      if (__DEV__) console.warn("Unhandled error in button press handler", error);
    });
  }
}

function renderIcon(icon: IconName | React.ReactNode, color: string, size: number) {
  if (isIconName(icon)) return <Icon name={icon} size={size} color={color} />;
  return icon;
}

/** The app's button. Prefer this over the legacy Primary/SecondaryButton wrappers. */
export function Button({
  label,
  onPress,
  loading = false,
  disabled = false,
  style,
  textStyle,
  accessibilityLabel,
  accessibilityHint,
  icon,
  trailingIcon,
  testID,
  size = "md",
  fullWidth = false,
  variant = "primary",
}: ButtonProps & { variant?: ButtonVariant }) {
  const theme = useAppTheme();
  const inactive = disabled || loading;
  const palette = variantColors(variant, disabled, theme);
  const iconSize = size === "sm" ? 16 : 20;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel || label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: inactive, busy: loading }}
      testID={testID}
      onPress={() => {
        if (!inactive) runPress(onPress);
      }}
      disabled={inactive}
      style={({ pressed }) => [
        styles.base,
        {
          minHeight: HEIGHTS[size],
          paddingHorizontal: PADDING[size],
          backgroundColor: palette.background,
          borderColor: palette.border,
          borderWidth: variant === "secondary" ? 1 : 0,
          opacity: pressed ? 0.85 : 1,
        },
        fullWidth && styles.fullWidth,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={palette.text} size="small" />
      ) : (
        <View style={styles.content}>
          {icon ? renderIcon(icon, palette.text, iconSize) : null}
          <Text
            numberOfLines={1}
            style={[styles.text, { fontSize: FONT_SIZE[size], color: palette.text }, textStyle]}
          >
            {label}
          </Text>
          {trailingIcon ? <Icon name={trailingIcon} size={iconSize} color={palette.text} /> : null}
        </View>
      )}
    </Pressable>
  );
}

/** Filled call-to-action button. */
export function PrimaryButton(props: ButtonProps) {
  return <Button {...props} variant="primary" />;
}

/** Outlined secondary action button. */
export function SecondaryButton(props: ButtonProps) {
  return <Button {...props} variant="secondary" />;
}

/** Low-emphasis text button (e.g. "Skip", "View all"). */
export function GhostButton(props: ButtonProps) {
  return <Button {...props} variant="ghost" />;
}

/** Filled button for irreversible actions. */
export function DestructiveButton(props: ButtonProps) {
  return <Button {...props} variant="destructive" />;
}

/** A square, icon-only button. Always pass an `accessibilityLabel`. */
export function IconButton({
  icon,
  onPress,
  size = 40,
  loading = false,
  disabled = false,
  style,
  accessibilityLabel,
  accessibilityHint,
  testID,
  variant = "plain",
  iconColor,
}: IconButtonProps) {
  const { colors } = useAppTheme();
  const inactive = disabled || loading;
  const background =
    variant === "filled"
      ? disabled
        ? colors.surfaceVariant
        : colors.primary
      : variant === "tonal"
        ? colors.surfaceVariant
        : "transparent";
  const foreground =
    iconColor ??
    (disabled ? colors.outline : variant === "filled" ? colors.onPrimary : colors.onSurface);
  // Keep the touch target at least 44pt even for small visual buttons.
  const hitSlop = Math.max(0, (tokens.layout.minTouchTarget - size) / 2);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: inactive, busy: loading }}
      testID={testID}
      disabled={inactive}
      hitSlop={hitSlop}
      onPress={() => {
        if (!inactive) runPress(onPress);
      }}
      style={({ pressed }) => [
        styles.iconBase,
        {
          width: size,
          height: size,
          backgroundColor: pressed && variant === "plain" ? colors.surfaceVariant : background,
          opacity: pressed && variant !== "plain" ? 0.85 : 1,
        },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={foreground} size="small" />
      ) : (
        renderIcon(icon, foreground, Math.round(size * 0.55))
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minWidth: tokens.layout.minTouchTarget,
    borderRadius: tokens.radii.md,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: tokens.spacing.sm,
  },
  fullWidth: { alignSelf: "stretch" },
  content: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: tokens.spacing.sm,
    flexShrink: 1,
  },
  text: { fontWeight: "600", textAlign: "center", flexShrink: 1 },
  iconBase: {
    borderRadius: tokens.radii.full,
    alignItems: "center",
    justifyContent: "center",
  },
});
