import { Text, TextInput, type TextInputProps } from "@/components/ui/Typography";
import { tokens } from "@/theme/tokens";
import { useAppTheme } from "@/theme/useAppTheme";
import { useState } from "react";
import { type StyleProp, StyleSheet, View, type ViewStyle } from "react-native";
import { Icon, type IconName } from "./Icon";

export interface TextFieldProps extends TextInputProps {
  label?: string;
  /** Supporting text under the field. Replaced by `error` when present. */
  helperText?: string;
  /** Error message; also switches the field to its error colors. */
  error?: string | null;
  leadingIcon?: IconName;
  containerStyle?: StyleProp<ViewStyle>;
}

/** A labeled text input with helper / error text, following the theme. */
export function TextField({
  label,
  helperText,
  error,
  leadingIcon,
  containerStyle,
  style,
  editable = true,
  onFocus,
  onBlur,
  accessibilityLabel,
  ref,
  ...props
}: TextFieldProps) {
  const { colors } = useAppTheme();
  const [focused, setFocused] = useState(false);
  // shadcn input: hairline `input` border, `ring` color on focus.
  const borderColor = error ? colors.error : focused ? colors.outline : colors.outlineVariant;

  return (
    <View style={[styles.container, containerStyle]}>
      {label ? (
        <Text variant="label" style={{ color: colors.onSurface }}>
          {label}
        </Text>
      ) : null}
      <View
        style={[
          styles.field,
          {
            borderColor,
            borderWidth: 1,
            backgroundColor: colors.surface,
            opacity: editable ? 1 : 0.6,
          },
        ]}
      >
        {leadingIcon ? <Icon name={leadingIcon} size="md" color="onSurfaceVariant" /> : null}
        <TextInput
          ref={ref}
          editable={editable}
          placeholderTextColor={colors.outline}
          accessibilityLabel={accessibilityLabel ?? label}
          onFocus={(event) => {
            setFocused(true);
            onFocus?.(event);
          }}
          onBlur={(event) => {
            setFocused(false);
            onBlur?.(event);
          }}
          style={[styles.input, { color: colors.onSurface }, style]}
          {...props}
        />
      </View>
      {error ? (
        <Text variant="caption" tone="error" accessibilityLiveRegion="polite">
          {error}
        </Text>
      ) : helperText ? (
        <Text variant="caption" tone="muted">
          {helperText}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: tokens.spacing.xs },
  field: {
    flexDirection: "row",
    alignItems: "center",
    gap: tokens.spacing.sm,
    minHeight: tokens.layout.controlHeight,
    borderRadius: tokens.radii.md,
    paddingHorizontal: tokens.spacing.md,
  },
  input: {
    flex: 1,
    fontSize: tokens.typography.body.fontSize,
    paddingVertical: tokens.spacing.sm,
  },
});
