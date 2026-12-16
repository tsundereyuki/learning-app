import { Text } from "@/components/ui/Typography";
import { tokens } from "@/theme/tokens";
import { useAppTheme } from "@/theme/useAppTheme";
import type React from "react";
import { Pressable, type StyleProp, StyleSheet, View, type ViewStyle } from "react-native";
import { Icon, type IconName, isIconName } from "./Icon";

export interface ListItemProps {
  title: string;
  subtitle?: string | null;
  /** Small text above the title (e.g. a date or a category). */
  overline?: string | null;
  /** An icon name (shown in a tinted square) or any element. */
  leading?: IconName | React.ReactNode;
  /** Any element shown on the right, e.g. a Badge or a value. */
  trailing?: React.ReactNode;
  /** Shows a chevron; defaults to true when the item is pressable. */
  showChevron?: boolean;
  onPress?: () => void;
  onLongPress?: () => void;
  disabled?: boolean;
  /** Destructive rows (e.g. "Delete account") use the error color. */
  destructive?: boolean;
  accessibilityLabel?: string;
  accessibilityHint?: string;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

/** A single row of a list or settings group. */
export function ListItem({
  title,
  subtitle,
  overline,
  leading,
  trailing,
  showChevron,
  onPress,
  onLongPress,
  disabled = false,
  destructive = false,
  accessibilityLabel,
  accessibilityHint,
  style,
  testID,
}: ListItemProps) {
  const { colors } = useAppTheme();
  const pressable = Boolean(onPress || onLongPress);
  const chevron = showChevron ?? Boolean(onPress);
  const titleColor = destructive ? colors.error : colors.onSurface;

  const content = (
    <>
      {leading ? (
        isIconName(leading) ? (
          <View
            style={[
              styles.leadingIcon,
              { backgroundColor: destructive ? colors.errorContainer : colors.surfaceVariant },
            ]}
          >
            <Icon name={leading} size="md" color={destructive ? colors.error : colors.primary} />
          </View>
        ) : (
          <View style={styles.leading}>{leading}</View>
        )
      ) : null}
      <View style={styles.body}>
        {overline ? (
          <Text variant="caption" tone="muted" numberOfLines={1}>
            {overline}
          </Text>
        ) : null}
        <Text variant="bodyStrong" style={{ color: titleColor }} numberOfLines={2}>
          {title}
        </Text>
        {subtitle ? (
          <Text variant="bodySmall" tone="muted" numberOfLines={2}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {trailing ? <View style={styles.trailing}>{trailing}</View> : null}
      {chevron ? <Icon name="chevron-right" size="md" color="outline" /> : null}
    </>
  );

  if (!pressable) {
    return (
      <View testID={testID} style={[styles.row, style]}>
        {content}
      </View>
    );
  }

  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? [title, subtitle].filter(Boolean).join(", ")}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      onLongPress={onLongPress}
      style={({ pressed }) => [
        styles.row,
        pressed && { backgroundColor: colors.surfaceVariant },
        disabled && styles.disabled,
        style,
      ]}
    >
      {content}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: tokens.spacing.md,
    minHeight: 56,
    paddingHorizontal: tokens.spacing.lg,
    paddingVertical: tokens.spacing.md,
  },
  leadingIcon: {
    width: 40,
    height: 40,
    borderRadius: tokens.radii.md,
    alignItems: "center",
    justifyContent: "center",
  },
  leading: { alignItems: "center", justifyContent: "center" },
  body: { flex: 1, gap: tokens.spacing.xxs },
  trailing: { alignItems: "flex-end", justifyContent: "center" },
  disabled: { opacity: 0.5 },
});
