import { elevationStyle } from "@/theme/elevation";
import { type ElevationLevel, type Spacing, tokens } from "@/theme/tokens";
import { useAppTheme } from "@/theme/useAppTheme";
import type React from "react";
import { Pressable, type StyleProp, StyleSheet, View, type ViewStyle } from "react-native";

export interface CardProps {
  children?: React.ReactNode;
  /** `outlined` (default) has a hairline border, `elevated` a soft shadow, `filled` a tinted fill. */
  variant?: "outlined" | "elevated" | "filled";
  /** Inner padding from the spacing scale. Defaults to `lg` (16). */
  padding?: Spacing;
  /** Makes the whole card pressable. */
  onPress?: () => void;
  accessibilityLabel?: string;
  accessibilityHint?: string;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

/** A container for a group of related content. */
export function Card({
  children,
  variant = "outlined",
  padding = "lg",
  onPress,
  accessibilityLabel,
  accessibilityHint,
  disabled = false,
  style,
  testID,
}: CardProps) {
  const theme = useAppTheme();
  const { colors } = theme;
  const level: ElevationLevel = variant === "elevated" ? "md" : "none";
  const surface: ViewStyle = {
    padding: tokens.spacing[padding],
    backgroundColor: variant === "filled" ? colors.surfaceVariant : colors.surface,
    borderColor: variant === "outlined" ? colors.outlineVariant : "transparent",
    borderWidth: variant === "outlined" ? StyleSheet.hairlineWidth * 2 : 0,
    ...elevationStyle(level, theme),
  };

  if (!onPress) {
    return (
      <View testID={testID} style={[styles.base, surface, style]}>
        {children}
      </View>
    );
  }

  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.base, surface, pressed && styles.pressed, style]}
    >
      {children}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: { borderRadius: tokens.radii.lg },
  pressed: { opacity: 0.85 },
});
