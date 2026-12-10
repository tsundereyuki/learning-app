import type { MaterialSummary } from "@/api/types";
import { Text } from "@/components/ui/Typography";
import i18n from "@/i18n";
import { useAppTheme } from "@/theme/useAppTheme";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { StyleSheet, View } from "react-native";
import { materialTypeIconName, materialTypeTone } from "../itemIcons";
import { materialMetaLine } from "../itemMeta";
import { IconTile, NeutralBadge, RowAction, RowCard } from "./ListPrimitives";

interface MaterialRowProps {
  material: MaterialSummary;
  onPress: () => void;
  /** When set, a save toggle is shown. */
  onToggleSave?: () => void;
  saving?: boolean;
  /** When set, a delete action is shown. */
  onDelete?: () => void;
}

export function MaterialRow({
  material,
  onPress,
  onToggleSave,
  saving = false,
  onDelete,
}: MaterialRowProps) {
  const theme = useAppTheme();
  const meta = materialMetaLine(material);
  const isSample = material.generatedBy?.mode === "fixture";
  const hasActions = Boolean(onToggleSave || onDelete);

  return (
    <RowCard
      onPress={onPress}
      accessibilityLabel={[
        material.title,
        meta,
        material.isSaved ? i18n.t("library.saved") : null,
        isSample ? i18n.t("library.sampleBadge") : null,
      ]
        .filter(Boolean)
        .join(", ")}
      testID={`material-row-${material.id}`}
    >
      <IconTile icon={materialTypeIconName(material.type)} tone={materialTypeTone(material.type)} />
      <View style={styles.body}>
        <Text variant="bodyStrong" numberOfLines={2}>
          {material.title}
        </Text>
        <Text variant="caption" tone="muted" numberOfLines={1}>
          {meta}
        </Text>
        {isSample ? (
          <View style={styles.badges}>
            <NeutralBadge label={i18n.t("library.sampleBadge")} />
          </View>
        ) : null}
      </View>
      {onToggleSave ? (
        <RowAction
          icon={material.isSaved ? "bookmark" : "bookmark-outline"}
          color={material.isSaved ? theme.colors.primary : undefined}
          onPress={onToggleSave}
          busy={saving}
          selected={material.isSaved}
          accessibilityLabel={material.isSaved ? i18n.t("library.unsave") : i18n.t("library.save")}
          testID={`material-save-${material.id}`}
        />
      ) : material.isSaved ? (
        <MaterialCommunityIcons name="bookmark" size={18} color={theme.colors.primary} />
      ) : null}
      {onDelete ? (
        <RowAction
          icon="trash-can-outline"
          onPress={onDelete}
          accessibilityLabel={i18n.t("library.deleteItem", { title: material.title })}
          testID={`material-delete-${material.id}`}
        />
      ) : null}
      {hasActions ? null : (
        <MaterialCommunityIcons name="chevron-right" size={20} color={theme.colors.outline} />
      )}
    </RowCard>
  );
}

const styles = StyleSheet.create({
  body: { flex: 1, minWidth: 0, gap: 2 },
  badges: { flexDirection: "row", gap: 6, marginTop: 4 },
});
