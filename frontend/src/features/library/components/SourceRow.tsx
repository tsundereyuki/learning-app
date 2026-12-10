import type { Source } from "@/api/types";
import { Text } from "@/components/ui/Typography";
import i18n from "@/i18n";
import { useAppTheme } from "@/theme/useAppTheme";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { StyleSheet, View } from "react-native";
import { sourceKindIconName } from "../itemIcons";
import { sourceMetaLine } from "../itemMeta";
import { IconTile, RowAction, RowCard, StatusBadge } from "./ListPrimitives";

interface SourceRowProps {
  source: Source;
  onPress: () => void;
  /** When set, a delete action is shown instead of the chevron. */
  onDelete?: () => void;
  showSize?: boolean;
}

export function SourceRow({ source, onPress, onDelete, showSize = false }: SourceRowProps) {
  const theme = useAppTheme();
  const statusLabel = i18n.t(`enums.sourceStatuses.${source.status}`);
  // "Ready" is the normal state; only call out sources that need attention.
  const showStatus = source.status !== "ready";
  const meta = sourceMetaLine(source, { withSize: showSize });

  return (
    <RowCard
      onPress={onPress}
      accessibilityLabel={[source.title, showStatus ? statusLabel : null, meta]
        .filter(Boolean)
        .join(", ")}
      testID={`source-row-${source.id}`}
    >
      <IconTile icon={sourceKindIconName(source.kind)} tone="neutral" />
      <View style={styles.body}>
        <Text variant="bodyStrong" numberOfLines={2}>
          {source.title}
        </Text>
        <Text variant="caption" tone="muted" numberOfLines={1}>
          {meta}
        </Text>
        {showStatus ? (
          <View style={styles.badges}>
            <StatusBadge status={source.status} label={statusLabel} />
          </View>
        ) : null}
      </View>
      {onDelete ? (
        <RowAction
          icon="trash-can-outline"
          onPress={onDelete}
          accessibilityLabel={i18n.t("library.deleteItem", { title: source.title })}
          testID={`source-delete-${source.id}`}
        />
      ) : (
        <MaterialCommunityIcons name="chevron-right" size={20} color={theme.colors.outline} />
      )}
    </RowCard>
  );
}

const styles = StyleSheet.create({
  body: { flex: 1, minWidth: 0, gap: 2 },
  badges: { flexDirection: "row", gap: 6, marginTop: 4 },
});
