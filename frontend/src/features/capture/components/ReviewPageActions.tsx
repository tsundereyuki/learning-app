import { Text } from "@/components/ui/Typography";
import i18n from "@/i18n";
import { tokens } from "@/theme/tokens";
import { type AppTheme, useAppTheme } from "@/theme/useAppTheme";
import { useThemedStyles } from "@/theme/useThemedStyles";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import type { ComponentProps } from "react";
import { Pressable, StyleSheet, View } from "react-native";

interface ReviewPageActionsProps {
  disabled: boolean;
  canAddPage: boolean;
  onRetake: () => void;
  onRemove: () => void;
  onAddPage: () => void;
}

/** Per-page actions on the review screen. */
export function ReviewPageActions({
  disabled,
  canAddPage,
  onRetake,
  onRemove,
  onAddPage,
}: ReviewPageActionsProps) {
  return (
    <View style={styles.row}>
      <ActionButton
        icon="camera-retake-outline"
        label={i18n.t("review.retake")}
        onPress={onRetake}
        disabled={disabled}
      />
      <ActionButton
        icon="trash-can-outline"
        label={i18n.t("review.removePage")}
        onPress={onRemove}
        disabled={disabled}
        danger
      />
      <ActionButton
        icon="plus"
        label={i18n.t("review.addPage")}
        onPress={onAddPage}
        disabled={disabled || !canAddPage}
      />
    </View>
  );
}

function ActionButton({
  icon,
  label,
  onPress,
  disabled,
  danger,
}: {
  icon: ComponentProps<typeof MaterialCommunityIcons>["name"];
  label: string;
  onPress: () => void;
  disabled: boolean;
  danger?: boolean;
}) {
  const theme = useAppTheme();
  const themed = useThemedStyles(createStyles, theme);
  const color = danger ? theme.colors.error : theme.colors.onSurface;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        themed.button,
        pressed && themed.pressed,
        disabled && themed.disabled,
      ]}
    >
      <MaterialCommunityIcons name={icon} size={tokens.iconSize.md} color={color} />
      <Text style={[themed.label, { color }]} numberOfLines={1}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    gap: tokens.spacing.sm,
  },
});

const createStyles = (theme: AppTheme) =>
  StyleSheet.create({
    button: {
      flex: 1,
      alignItems: "center",
      justifyContent: "center",
      gap: tokens.spacing.xs,
      minHeight: 64,
      paddingHorizontal: tokens.spacing.sm,
      borderRadius: tokens.radii.md,
      borderWidth: 1,
      borderColor: theme.colors.outlineVariant,
      backgroundColor: theme.colors.surface,
    },
    pressed: {
      backgroundColor: theme.colors.surfaceVariant,
    },
    disabled: {
      opacity: 0.4,
    },
    label: {
      ...tokens.typography.caption,
      fontWeight: "600",
    },
  });
