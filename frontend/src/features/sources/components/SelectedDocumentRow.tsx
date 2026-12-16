import { Text } from "@/components/ui/Typography";
import i18n from "@/i18n";
import { formatBytes } from "@/lib/format";
import { tokens } from "@/theme/tokens";
import { type AppTheme, useAppTheme } from "@/theme/useAppTheme";
import { useThemedStyles } from "@/theme/useThemedStyles";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Pressable, StyleSheet, View } from "react-native";
import type { SelectedDocument } from "../hooks/useImportSelection";
import { SourceKindIcon } from "./SourceKindIcon";

interface SelectedDocumentRowProps {
  document: SelectedDocument;
  onRemove: () => void;
  disabled?: boolean;
}

/** The picked document file with its type, size and a remove button. */
export function SelectedDocumentRow({ document, onRemove, disabled }: SelectedDocumentRowProps) {
  const theme = useAppTheme();
  const styles = useThemedStyles(createStyles, theme);
  const meta = [
    i18n.t(`enums.sourceKinds.${document.kind}`),
    document.sizeBytes > 0 ? formatBytes(document.sizeBytes) : null,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <View style={styles.row}>
      <SourceKindIcon kind={document.kind} size={44} />
      <View style={styles.body}>
        <Text style={styles.name} numberOfLines={2}>
          {document.name}
        </Text>
        <Text style={styles.meta}>{meta}</Text>
      </View>
      {disabled ? null : (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={i18n.t("import.removeDocument")}
          onPress={onRemove}
          hitSlop={tokens.spacing.sm}
          style={({ pressed }) => [styles.remove, pressed && styles.removePressed]}
        >
          <MaterialCommunityIcons
            name="close"
            size={tokens.iconSize.md}
            color={theme.colors.onSurfaceVariant}
          />
        </Pressable>
      )}
    </View>
  );
}

const createStyles = (theme: AppTheme) =>
  StyleSheet.create({
    row: {
      flexDirection: "row",
      alignItems: "center",
      gap: tokens.spacing.md,
      padding: tokens.spacing.md,
      borderRadius: tokens.radii.lg,
      borderWidth: 1,
      borderColor: theme.colors.outlineVariant,
      backgroundColor: theme.colors.surface,
    },
    body: {
      flex: 1,
      gap: tokens.spacing.xxs,
    },
    name: {
      ...tokens.typography.bodyStrong,
      color: theme.colors.onSurface,
    },
    meta: {
      ...tokens.typography.caption,
      color: theme.colors.onSurfaceVariant,
    },
    remove: {
      width: 36,
      height: 36,
      borderRadius: tokens.radii.full,
      alignItems: "center",
      justifyContent: "center",
    },
    removePressed: {
      backgroundColor: theme.colors.surfaceVariant,
    },
  });
