import { Icon, type IconName } from "@/components/ui/Icon";
import { tokens } from "@/theme/tokens";
import type { ComponentProps } from "react";
import { Pressable, StyleSheet } from "react-native";
import { cameraChrome } from "./cameraChrome";

interface ChromeButtonProps {
  icon: IconName;
  accessibilityLabel: string;
  onPress: () => void;
  disabled?: boolean;
}

/** Round translucent icon button drawn over the camera feed. */
export function ChromeButton({ icon, accessibilityLabel, onPress, disabled }: ChromeButtonProps) {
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
        pressed && styles.pressed,
        disabled && styles.disabled,
      ]}
    >
      <Icon name={icon} size={tokens.iconSize.lg} color={cameraChrome.foreground} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    width: tokens.layout.minTouchTarget,
    height: tokens.layout.minTouchTarget,
    borderRadius: tokens.radii.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: cameraChrome.scrim,
  },
  pressed: {
    backgroundColor: cameraChrome.control,
  },
  disabled: {
    opacity: 0.4,
  },
});
