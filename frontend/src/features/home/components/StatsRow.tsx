import type { HomeResponse } from "@/api/types";
import { Text } from "@/components/ui/Typography";
import type { IconName } from "@/features/library/itemIcons";
import i18n from "@/i18n";
import { tokens } from "@/theme/tokens";
import { type AppTheme, useAppTheme } from "@/theme/useAppTheme";
import { useThemedStyles } from "@/theme/useThemedStyles";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { StyleSheet, View } from "react-native";

function StatTile({ icon, value, label }: { icon: IconName; value: number; label: string }) {
  const theme = useAppTheme();
  const styles = useThemedStyles(createStyles, theme);
  return (
    <View style={styles.tile} accessible accessibilityLabel={`${label}: ${value}`}>
      <MaterialCommunityIcons name={icon} size={tokens.iconSize.md} color={theme.colors.primary} />
      <Text variant="title" style={styles.value}>
        {String(value)}
      </Text>
      <Text variant="caption" tone="muted" numberOfLines={2}>
        {label}
      </Text>
    </View>
  );
}

export function StatsRow({ stats }: { stats: HomeResponse["stats"] }) {
  return (
    <View style={stylesStatic.row}>
      <StatTile
        icon="file-document-multiple-outline"
        value={stats.sources}
        label={i18n.t("home.statsSources")}
      />
      <StatTile
        icon="book-open-page-variant-outline"
        value={stats.materials}
        label={i18n.t("home.statsMaterials")}
      />
      <StatTile
        icon="calendar-check-outline"
        value={stats.sessionsLast7Days}
        label={i18n.t("home.statsSessions")}
      />
    </View>
  );
}

const stylesStatic = StyleSheet.create({
  row: { flexDirection: "row", gap: tokens.spacing.sm, marginTop: tokens.spacing.lg },
});

const createStyles = (theme: AppTheme) =>
  StyleSheet.create({
    tile: {
      flex: 1,
      padding: tokens.spacing.md,
      borderRadius: tokens.radii.lg,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: theme.colors.outlineVariant,
      backgroundColor: theme.colors.surface,
      gap: tokens.spacing.xxs,
    },
    value: { marginTop: tokens.spacing.xs },
  });
