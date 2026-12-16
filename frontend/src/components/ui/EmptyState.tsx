import { Text } from "@/components/ui/Typography";
import { tokens } from "@/theme/tokens";
import { useAppTheme } from "@/theme/useAppTheme";
import type React from "react";
import { type StyleProp, StyleSheet, View, type ViewStyle } from "react-native";
import { PrimaryButton, SecondaryButton } from "./Buttons";
import { Icon, type IconName, isIconName } from "./Icon";

const DEFAULT_ICON: IconName = "inbox-outline";

export interface EmptyStateProps {
  title: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
  secondaryActionLabel?: string;
  onSecondaryAction?: () => void;
  style?: StyleProp<ViewStyle>;
  /**
   * An icon name from the icon set (e.g. `"camera-outline"`) or a custom
   * element. Strings that are not icon names fall back to a neutral icon.
   */
  icon?: IconName | React.ReactNode;
  /** @deprecated Use `icon`. Kept for backward compatibility. */
  illustration?: string;
  testID?: string;
}

/** Shown when a list or screen has no content yet, with a call to action. */
export function EmptyState({
  title,
  description,
  actionLabel,
  onAction,
  secondaryActionLabel,
  onSecondaryAction,
  style,
  icon,
  illustration,
  testID = "empty-state",
}: EmptyStateProps) {
  const { colors } = useAppTheme();
  const requested = icon ?? illustration;
  const glyph =
    requested == null || typeof requested === "string"
      ? isIconName(requested)
        ? requested
        : DEFAULT_ICON
      : null;

  // Conditions are ternaries so an empty string never reaches a <View> as a
  // bare text node, which React Native rejects.
  return (
    <View testID={testID} style={[styles.container, style]}>
      <View style={[styles.iconCircle, { backgroundColor: colors.primaryContainer }]}>
        {glyph ? (
          <Icon name={glyph} size="xl" color="onPrimaryContainer" />
        ) : (
          (requested as React.ReactNode)
        )}
      </View>
      <Text variant="subtitle" accessibilityRole="header" style={styles.title}>
        {title}
      </Text>
      {description && description !== title ? (
        <Text variant="body" tone="muted" style={styles.description}>
          {description}
        </Text>
      ) : null}
      {actionLabel && onAction ? (
        <PrimaryButton label={actionLabel} onPress={onAction} style={styles.action} />
      ) : null}
      {secondaryActionLabel && onSecondaryAction ? (
        <SecondaryButton
          label={secondaryActionLabel}
          onPress={onSecondaryAction}
          style={styles.action}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: tokens.spacing["2xl"],
    paddingVertical: tokens.spacing["3xl"],
    alignItems: "center",
    justifyContent: "center",
    gap: tokens.spacing.sm,
  },
  iconCircle: {
    width: 64,
    height: 64,
    borderRadius: tokens.radii.full,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: tokens.spacing.sm,
  },
  title: { textAlign: "center" },
  description: { textAlign: "center", maxWidth: 320 },
  action: { minWidth: 180, marginTop: tokens.spacing.sm },
});
