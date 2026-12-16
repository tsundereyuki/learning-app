import type { Material } from "@/api/types";
import { Text } from "@/components/ui/Typography";
import i18n from "@/i18n";
import { formatDate } from "@/lib/format";
import { tokens } from "@/theme/tokens";
import { type AppTheme, useAppTheme } from "@/theme/useAppTheme";
import { useThemedStyles } from "@/theme/useThemedStyles";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { StyleSheet, TouchableOpacity, View } from "react-native";
import { materialCountLabel, materialItemCount, materialTypeColors } from "../materialDisplay";
import { MaterialTypeIcon } from "./MaterialTypeIcon";

interface MaterialHeroProps {
  material: Material;
  sourceTitle: string | null;
  onOpenSource?: () => void;
}

/** Title block of the material screen: type, title, item count, date and source. */
export function MaterialHero({ material, sourceTitle, onOpenSource }: MaterialHeroProps) {
  const theme = useAppTheme();
  const styles = useThemedStyles(createStyles, theme);
  const typeColors = materialTypeColors(theme, material.type);
  const count = materialItemCount(material);
  const language = i18n.language === "en" ? "en" : "th";

  return (
    <View style={styles.container}>
      <View style={styles.typeRow}>
        <MaterialTypeIcon type={material.type} size={36} />
        <View style={[styles.typeBadge, { backgroundColor: typeColors.bg }]}>
          <Text style={[styles.typeBadgeText, { color: typeColors.text }]}>
            {i18n.t(`enums.materialTypes.${material.type}`)}
          </Text>
        </View>
      </View>

      <Text accessibilityRole="header" style={styles.title}>
        {material.title}
      </Text>

      <Text style={styles.meta}>
        {`${materialCountLabel(material.type, count)}  ·  ${formatDate(material.createdAt, language)}`}
      </Text>

      {material.sourceId && sourceTitle ? (
        <TouchableOpacity
          accessibilityRole="link"
          accessibilityLabel={i18n.t("material.createdFrom", { sourceTitle })}
          disabled={!onOpenSource}
          onPress={onOpenSource}
          style={styles.sourceRow}
          testID="material-source-link"
        >
          <MaterialCommunityIcons
            name="file-document-outline"
            size={16}
            color={theme.colors.onSurfaceVariant}
          />
          <Text style={styles.sourceText} numberOfLines={1}>
            {i18n.t("material.createdFrom", { sourceTitle })}
          </Text>
          {onOpenSource ? (
            <MaterialCommunityIcons
              name="chevron-right"
              size={18}
              color={theme.colors.onSurfaceVariant}
            />
          ) : null}
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

const createStyles = (theme: AppTheme) =>
  StyleSheet.create({
    container: {
      paddingTop: 8,
      paddingBottom: 4,
    },
    typeRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
      marginBottom: 14,
    },
    typeBadge: {
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderRadius: tokens.radii.full,
    },
    typeBadgeText: {
      fontSize: 12,
      fontWeight: "600",
    },
    title: {
      fontSize: 24,
      lineHeight: 32,
      fontWeight: "700",
      color: theme.colors.onSurface,
    },
    meta: {
      marginTop: 6,
      fontSize: 14,
      color: theme.colors.onSurfaceVariant,
    },
    sourceRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      marginTop: 14,
      paddingVertical: 10,
      paddingHorizontal: 12,
      borderRadius: tokens.radii.md,
      backgroundColor: theme.colors.surfaceVariant,
      alignSelf: "flex-start",
      maxWidth: "100%",
    },
    sourceText: {
      flexShrink: 1,
      fontSize: 13,
      fontWeight: "500",
      color: theme.colors.onSurfaceVariant,
    },
  });
