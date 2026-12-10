import type { Source } from "@/api/types";
import { Text } from "@/components/ui/Typography";
import i18n from "@/i18n";
import { tokens } from "@/theme/tokens";
import { type AppTheme, useAppTheme } from "@/theme/useAppTheme";
import { useThemedStyles } from "@/theme/useThemedStyles";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { StyleSheet, View } from "react-native";
import type { IconName } from "../materialDisplay";

const SOURCE_KIND_ICONS: Record<string, IconName> = {
  images: "image-multiple-outline",
  pdf: "file-pdf-box",
  docx: "file-word-outline",
  txt: "file-document-outline",
};

/** Compact card naming the source a material will be generated from. */
export function SourceSummaryCard({ source }: { source: Source }) {
  const theme = useAppTheme();
  const styles = useThemedStyles(createStyles, theme);
  const meta = [
    i18n.t(`enums.sourceKinds.${source.kind}`),
    source.pageCount > 0 ? i18n.t("source.pagesCount", { count: source.pageCount }) : null,
  ]
    .filter(Boolean)
    .join("  ·  ");

  return (
    <View style={styles.card}>
      <View style={styles.icon}>
        <MaterialCommunityIcons
          name={SOURCE_KIND_ICONS[source.kind] ?? "file-document-outline"}
          size={22}
          color={theme.colors.onSurfaceVariant}
        />
      </View>
      <View style={styles.info}>
        <Text style={styles.title} numberOfLines={2}>
          {source.title}
        </Text>
        <Text style={styles.meta} numberOfLines={1}>
          {meta}
        </Text>
      </View>
    </View>
  );
}

const createStyles = (theme: AppTheme) =>
  StyleSheet.create({
    card: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
      padding: 12,
      borderRadius: tokens.radii.lg,
      backgroundColor: theme.colors.surfaceVariant,
    },
    icon: {
      width: 40,
      height: 40,
      borderRadius: tokens.radii.md,
      backgroundColor: theme.colors.surface,
      alignItems: "center",
      justifyContent: "center",
    },
    info: {
      flex: 1,
    },
    title: {
      fontSize: 15,
      fontWeight: "600",
      color: theme.colors.onSurface,
    },
    meta: {
      marginTop: 2,
      fontSize: 13,
      color: theme.colors.onSurfaceVariant,
    },
  });
