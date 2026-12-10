import type { User } from "@/api/types";
import { Text } from "@/components/ui/Typography";
import i18n from "@/i18n";
import { tokens } from "@/theme/tokens";
import { type AppTheme, useAppTheme } from "@/theme/useAppTheme";
import { useThemedStyles } from "@/theme/useThemedStyles";
import { StyleSheet, View } from "react-native";

/** Up to two initials from a display name; "?" when there is none. */
export function initialsOf(displayName: string | null | undefined): string {
  const initials = (displayName ?? "")
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => Array.from(part)[0] ?? "")
    .join("")
    .toUpperCase();
  return Array.from(initials).slice(0, 2).join("") || "?";
}

export function ProfileCard({ user, isGuest }: { user: User; isGuest: boolean }) {
  const theme = useAppTheme();
  const styles = useThemedStyles(createStyles, theme);
  const badge = isGuest ? i18n.t("settings.guestBadge") : i18n.t("settings.registeredBadge");
  return (
    <View style={styles.row} accessible accessibilityLabel={`${user.displayName}, ${badge}`}>
      <View style={styles.avatar}>
        <Text variant="subtitle" style={styles.avatarText}>
          {initialsOf(user.displayName)}
        </Text>
      </View>
      <View style={styles.body}>
        <Text variant="subtitle" numberOfLines={1}>
          {user.displayName}
        </Text>
        {user.email ? (
          <Text variant="bodySmall" tone="muted" numberOfLines={1}>
            {user.email}
          </Text>
        ) : null}
        <View style={[styles.badge, isGuest ? styles.badgeGuest : styles.badgeMember]}>
          <Text
            variant="caption"
            style={[styles.badgeText, isGuest ? styles.badgeGuestText : styles.badgeMemberText]}
          >
            {badge}
          </Text>
        </View>
      </View>
    </View>
  );
}

const createStyles = (theme: AppTheme) =>
  StyleSheet.create({
    row: {
      flexDirection: "row",
      alignItems: "center",
      gap: tokens.spacing.lg,
      padding: tokens.spacing.lg,
    },
    avatar: {
      width: 56,
      height: 56,
      borderRadius: tokens.radii.full,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: theme.colors.primaryContainer,
    },
    avatarText: { color: theme.colors.onPrimaryContainer },
    body: { flex: 1, minWidth: 0, gap: tokens.spacing.xxs },
    badge: {
      alignSelf: "flex-start",
      marginTop: tokens.spacing.xs,
      paddingHorizontal: tokens.spacing.sm,
      paddingVertical: tokens.spacing.xxs,
      borderRadius: tokens.radii.full,
    },
    badgeText: { fontWeight: "600" },
    badgeGuest: { backgroundColor: theme.colors.surfaceVariant },
    badgeGuestText: { color: theme.colors.onSurfaceVariant },
    badgeMember: { backgroundColor: theme.colors.successContainer },
    badgeMemberText: { color: theme.colors.onSuccessContainer },
  });
