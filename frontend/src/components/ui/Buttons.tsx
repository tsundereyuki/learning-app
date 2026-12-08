import { Text } from "@/components/ui/Typography";
import { haptics } from "@/lib/haptics";
import { tokens } from "@/theme/tokens";
import { useAppTheme } from "@/theme/useAppTheme";
import type React from "react";
import {
  ActivityIndicator,
  type StyleProp,
  StyleSheet,
  type TextStyle,
  TouchableOpacity,
  type ViewStyle,
} from "react-native";

interface ButtonProps {
  label: string;
  onPress: () => void | Promise<void>;
  loading?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
  accessibilityLabel?: string;
  icon?: React.ReactNode;
  testID?: string;
}

interface IconButtonProps extends Omit<ButtonProps, "label" | "textStyle" | "icon"> {
  icon: React.ReactNode;
  size?: number;
}

export function PrimaryButton(props: ButtonProps) {
  return <TextButton {...props} variant="primary" />;
}

export function SecondaryButton(props: ButtonProps) {
  return <TextButton {...props} variant="secondary" />;
}

function TextButton({
  label,
  onPress,
  loading = false,
  disabled = false,
  style,
  textStyle,
  accessibilityLabel,
  icon,
  testID,
  variant,
}: ButtonProps & { variant: "primary" | "secondary" }) {
  const { colors } = useAppTheme();
  const primary = variant === "primary";
  const inactive = disabled || loading;
  const textColor = primary
    ? disabled
      ? colors.onSurfaceVariant
      : colors.onPrimary
    : disabled
      ? colors.outline
      : colors.primary;
  const handlePress = () => {
    if (inactive) return;
    haptics.light();
    onPress();
  };

  return (
    <TouchableOpacity
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel || label}
      accessibilityState={{ disabled: inactive, busy: loading }}
      testID={testID}
      activeOpacity={primary ? 0.82 : 0.78}
      onPress={handlePress}
      disabled={inactive}
      style={[
        styles.base,
        primary ? styles.primaryShadow : styles.outline,
        primary
          ? {
              backgroundColor: disabled ? colors.surfaceVariant : colors.primary,
              shadowColor: colors.primary,
            }
          : {
              backgroundColor: "transparent",
              borderColor: disabled ? colors.outlineVariant : colors.outline,
            },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={primary ? colors.onPrimary : colors.primary} size="small" />
      ) : (
        <>
          {icon}
          <Text
            style={[
              styles.text,
              { fontWeight: primary ? "700" : "600", color: textColor, marginLeft: icon ? 8 : 0 },
              textStyle,
            ]}
          >
            {label}
          </Text>
        </>
      )}
    </TouchableOpacity>
  );
}

export function IconButton({
  icon,
  onPress,
  size = 40,
  loading = false,
  disabled = false,
  style,
  accessibilityLabel,
  testID,
}: IconButtonProps) {
  const { colors } = useAppTheme();
  const inactive = disabled || loading;
  return (
    <TouchableOpacity
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled: inactive, busy: loading }}
      testID={testID}
      activeOpacity={0.7}
      disabled={inactive}
      onPress={() => {
        if (inactive) return;
        haptics.light();
        onPress();
      }}
      style={[
        styles.iconBase,
        {
          width: size,
          height: size,
          backgroundColor: disabled ? colors.surfaceVariant : colors.surface,
        },
        style,
      ]}
    >
      {loading ? <ActivityIndicator color={colors.primary} size="small" /> : icon}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: 52,
    minWidth: 44,
    borderRadius: tokens.radii.full,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  primaryShadow: {
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.18,
    shadowRadius: 12,
    elevation: 4,
  },
  outline: { borderWidth: 1.5 },
  text: { fontSize: 16, textAlign: "center" },
  iconBase: { borderRadius: tokens.radii.full, alignItems: "center", justifyContent: "center" },
});
