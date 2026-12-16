import { Text } from "@/components/ui/Typography";
import { sourceStatusColors } from "@/features/sources/sourceDisplay";
import i18n from "@/i18n";
import { tokens } from "@/theme/tokens";
import { type AppTheme, useAppTheme } from "@/theme/useAppTheme";
import { useThemedStyles } from "@/theme/useThemedStyles";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import type React from "react";
import {
  ActivityIndicator,
  Pressable,
  type StyleProp,
  StyleSheet,
  View,
  type ViewStyle,
} from "react-native";
import type { IconName } from "../itemIcons";

/**
 * Small building blocks shared by the Home, Library, History and Settings
 * screens: page header, section header, icon tile, status badge, list footer
 * and loading placeholders.
 */

export function ScreenHeader({
  title,
  subtitle,
  right,
}: {
  title: string;
  subtitle?: string;
  right?: React.ReactNode;
}) {
  const theme = useAppTheme();
  const styles = useThemedStyles(createStyles, theme);
  return (
    <View style={styles.screenHeader}>
      <View style={styles.flex}>
        <Text variant="headline" accessibilityRole="header">
          {title}
        </Text>
        {subtitle ? (
          <Text variant="bodySmall" tone="muted" style={styles.screenSubtitle}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {right}
    </View>
  );
}

export function SectionHeader({
  title,
  actionLabel,
  actionAccessibilityLabel,
  onAction,
}: {
  title: string;
  actionLabel?: string;
  actionAccessibilityLabel?: string;
  onAction?: () => void;
}) {
  const theme = useAppTheme();
  const styles = useThemedStyles(createStyles, theme);
  return (
    <View style={styles.sectionHeader}>
      <Text variant="subtitle" accessibilityRole="header" style={styles.flex}>
        {title}
      </Text>
      {actionLabel && onAction ? (
        <Pressable
          onPress={onAction}
          accessibilityRole="button"
          accessibilityLabel={actionAccessibilityLabel ?? actionLabel}
          hitSlop={8}
          style={({ pressed }) => [styles.sectionAction, pressed && styles.pressed]}
        >
          <Text variant="label" tone="primary">
            {actionLabel}
          </Text>
          <MaterialCommunityIcons
            name="chevron-right"
            size={tokens.iconSize.md}
            color={theme.colors.primary}
          />
        </Pressable>
      ) : null}
    </View>
  );
}

export type IconTileTone = "primary" | "neutral" | "info" | "tertiary" | "error";

function toneColors(theme: AppTheme, tone: IconTileTone) {
  const { colors } = theme;
  switch (tone) {
    case "primary":
      return { bg: colors.primaryContainer, fg: colors.onPrimaryContainer };
    case "info":
      return { bg: colors.infoContainer, fg: colors.onInfoContainer };
    case "tertiary":
      return { bg: colors.tertiaryContainer, fg: colors.onTertiaryContainer };
    case "error":
      return { bg: colors.errorContainer, fg: colors.onErrorContainer };
    default:
      return { bg: colors.surfaceVariant, fg: colors.onSurfaceVariant };
  }
}

export function IconTile({
  icon,
  tone = "neutral",
  size = 44,
}: {
  icon: IconName;
  tone?: IconTileTone;
  size?: number;
}) {
  const theme = useAppTheme();
  const { bg, fg } = toneColors(theme, tone);
  return (
    <View
      importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden
      style={[
        stylesStatic.iconTile,
        { width: size, height: size, backgroundColor: bg, borderRadius: tokens.radii.md },
      ]}
    >
      <MaterialCommunityIcons name={icon} size={Math.round(size * 0.5)} color={fg} />
    </View>
  );
}

/** Pill showing a source / job status with semantic colors. */
export function StatusBadge({ status, label }: { status: string; label: string }) {
  const theme = useAppTheme();
  const colors = sourceStatusColors(theme, status);
  return (
    <View style={[stylesStatic.badge, { backgroundColor: colors.bg }]}>
      <Text variant="caption" style={[stylesStatic.badgeText, { color: colors.text }]}>
        {label}
      </Text>
    </View>
  );
}

/** Neutral pill, e.g. "Sample" for fixture-generated content. */
export function NeutralBadge({ label }: { label: string }) {
  const theme = useAppTheme();
  return (
    <View style={[stylesStatic.badge, { backgroundColor: theme.colors.warningContainer }]}>
      <Text
        variant="caption"
        style={[stylesStatic.badgeText, { color: theme.colors.onWarningContainer }]}
      >
        {label}
      </Text>
    </View>
  );
}

/** Card container used for list rows. Pressable when `onPress` is given. */
export function RowCard({
  children,
  onPress,
  accessibilityLabel,
  accessibilityHint,
  style,
  testID,
}: {
  children: React.ReactNode;
  onPress?: () => void;
  accessibilityLabel?: string;
  accessibilityHint?: string;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}) {
  const theme = useAppTheme();
  const styles = useThemedStyles(createStyles, theme);
  if (!onPress) {
    return <View style={[styles.rowCard, style]}>{children}</View>;
  }
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityHint={accessibilityHint}
      testID={testID}
      android_ripple={{ color: theme.colors.surfaceVariant }}
      style={({ pressed }) => [styles.rowCard, pressed && styles.rowPressed, style]}
    >
      {children}
    </Pressable>
  );
}

/** Small round icon button used for row actions (save, delete). */
export function RowAction({
  icon,
  onPress,
  accessibilityLabel,
  color,
  disabled = false,
  busy = false,
  selected,
  testID,
}: {
  icon: IconName;
  onPress: () => void;
  accessibilityLabel: string;
  color?: string;
  disabled?: boolean;
  busy?: boolean;
  selected?: boolean;
  testID?: string;
}) {
  const theme = useAppTheme();
  const styles = useThemedStyles(createStyles, theme);
  const inactive = disabled || busy;
  return (
    <Pressable
      onPress={onPress}
      disabled={inactive}
      hitSlop={4}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled: inactive, busy, selected }}
      testID={testID}
      style={({ pressed }) => [styles.rowAction, pressed && styles.rowActionPressed]}
    >
      {busy ? (
        <ActivityIndicator size="small" color={theme.colors.primary} />
      ) : (
        <MaterialCommunityIcons
          name={icon}
          size={tokens.iconSize.md + 2}
          color={inactive ? theme.colors.outline : (color ?? theme.colors.onSurfaceVariant)}
        />
      )}
    </Pressable>
  );
}

/** "Load more" button shown under a paginated list. */
export function LoadMoreButton({
  label,
  loading,
  onPress,
}: {
  label: string;
  loading: boolean;
  onPress: () => void;
}) {
  const theme = useAppTheme();
  const styles = useThemedStyles(createStyles, theme);
  return (
    <Pressable
      onPress={onPress}
      disabled={loading}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: loading, busy: loading }}
      style={({ pressed }) => [styles.loadMore, pressed && styles.pressed]}
    >
      {loading ? (
        <ActivityIndicator size="small" color={theme.colors.primary} />
      ) : (
        <Text variant="label" tone="primary">
          {label}
        </Text>
      )}
    </Pressable>
  );
}

/** Static placeholder rows shown while a list loads for the first time. */
export function SkeletonList({ count = 3 }: { count?: number }) {
  const theme = useAppTheme();
  const styles = useThemedStyles(createStyles, theme);
  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={i18n.t("common.loading")}
      testID="skeleton-list"
    >
      {Array.from({ length: count }, (_, index) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: static placeholders never reorder.
        <View key={index} style={styles.rowCard}>
          <View style={styles.skeletonTile} />
          <View style={styles.flex}>
            <View style={[styles.skeletonLine, { width: "70%" }]} />
            <View style={[styles.skeletonLine, styles.skeletonLineShort]} />
          </View>
        </View>
      ))}
    </View>
  );
}

const stylesStatic = StyleSheet.create({
  iconTile: { alignItems: "center", justifyContent: "center" },
  badge: {
    paddingHorizontal: tokens.spacing.sm,
    paddingVertical: tokens.spacing.xxs,
    borderRadius: tokens.radii.full,
    alignSelf: "flex-start",
  },
  badgeText: { fontWeight: "600" },
});

const createStyles = (theme: AppTheme) =>
  StyleSheet.create({
    flex: { flex: 1, minWidth: 0 },
    pressed: { opacity: 0.6 },
    screenHeader: {
      flexDirection: "row",
      alignItems: "flex-start",
      gap: tokens.spacing.md,
      marginBottom: tokens.spacing.xl,
    },
    screenSubtitle: { marginTop: tokens.spacing.xxs },
    sectionHeader: {
      flexDirection: "row",
      alignItems: "center",
      marginTop: tokens.spacing["2xl"],
      marginBottom: tokens.spacing.md,
    },
    sectionAction: {
      flexDirection: "row",
      alignItems: "center",
      minHeight: tokens.layout.minTouchTarget,
      paddingLeft: tokens.spacing.sm,
    },
    rowCard: {
      flexDirection: "row",
      alignItems: "center",
      gap: tokens.spacing.md,
      padding: tokens.spacing.md,
      marginBottom: tokens.spacing.sm,
      borderRadius: tokens.radii.lg,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: theme.colors.outlineVariant,
      backgroundColor: theme.colors.surface,
      overflow: "hidden",
    },
    rowPressed: { backgroundColor: theme.colors.surfaceVariant },
    rowAction: {
      width: tokens.layout.minTouchTarget,
      height: tokens.layout.minTouchTarget,
      borderRadius: tokens.radii.full,
      alignItems: "center",
      justifyContent: "center",
    },
    rowActionPressed: { backgroundColor: theme.colors.surfaceVariant },
    loadMore: {
      minHeight: tokens.layout.controlHeight,
      alignItems: "center",
      justifyContent: "center",
      marginTop: tokens.spacing.xs,
    },
    skeletonTile: {
      width: 44,
      height: 44,
      borderRadius: tokens.radii.md,
      backgroundColor: theme.colors.surfaceVariant,
    },
    skeletonLine: {
      height: 12,
      borderRadius: tokens.radii.xs,
      backgroundColor: theme.colors.surfaceVariant,
      marginVertical: tokens.spacing.xs,
    },
    skeletonLineShort: { width: "40%" },
  });
