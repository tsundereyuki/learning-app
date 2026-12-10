import type { Source } from "@/api/types";
import { Text } from "@/components/ui/Typography";
import i18n from "@/i18n";
import { formatBytes, formatDate } from "@/lib/format";
import { tokens } from "@/theme/tokens";
import { type AppTheme, useAppTheme } from "@/theme/useAppTheme";
import { useThemedStyles } from "@/theme/useThemedStyles";
import { StyleSheet, View } from "react-native";
import { sourceStatusColors } from "../sourceDisplay";
import { SourceKindIcon } from "./SourceKindIcon";
import { StatusBadge } from "./StatusBadge";

/** Title block of the source screen: kind, title, facts and status. */
export function SourceHero({ source }: { source: Source }) {
  const theme = useAppTheme();
  const styles = useThemedStyles(createStyles, theme);
  const facts = [
    i18n.t(`enums.sourceKinds.${source.kind}`),
    source.pageCount > 0 ? i18n.t("source.pagesCount", { count: source.pageCount }) : null,
    source.sizeBytes > 0 ? formatBytes(source.sizeBytes) : null,
  ].filter(Boolean);

  return (
    <View style={styles.container}>
      <SourceKindIcon kind={source.kind} size={56} />
      <View style={styles.body}>
        <Text style={styles.title} accessibilityRole="header">
          {source.title}
        </Text>
        <Text style={styles.meta}>{facts.join(" · ")}</Text>
        <View style={styles.footer}>
          <StatusBadge
            label={i18n.t(`enums.sourceStatuses.${source.status}`)}
            colors={sourceStatusColors(theme, source.status)}
          />
          <Text style={styles.date}>
            {formatDate(source.createdAt, i18n.language as "th" | "en")}
          </Text>
        </View>
      </View>
    </View>
  );
}

const createStyles = (theme: AppTheme) =>
  StyleSheet.create({
    container: {
      flexDirection: "row",
      alignItems: "flex-start",
      gap: tokens.spacing.lg,
    },
    body: {
      flex: 1,
      gap: tokens.spacing.xs,
    },
    title: {
      ...tokens.typography.title,
      color: theme.colors.onSurface,
    },
    meta: {
      ...tokens.typography.bodySmall,
      color: theme.colors.onSurfaceVariant,
    },
    footer: {
      flexDirection: "row",
      alignItems: "center",
      flexWrap: "wrap",
      gap: tokens.spacing.sm,
      marginTop: tokens.spacing.xs,
    },
    date: {
      ...tokens.typography.caption,
      color: theme.colors.onSurfaceVariant,
    },
  });
