import { Text } from "@/components/ui/Typography";
import i18n from "@/i18n";
import { tokens } from "@/theme/tokens";
import { type AppTheme, useAppTheme } from "@/theme/useAppTheme";
import { useThemedStyles } from "@/theme/useThemedStyles";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { Pressable, StyleSheet, View } from "react-native";

interface SelectedPhotosGridProps {
  uris: string[];
  max: number;
  onRemove: (uri: string) => void;
  onAdd?: () => void;
  disabled?: boolean;
}

/** Thumbnails of the picked photos, in upload order, with remove buttons. */
export function SelectedPhotosGrid({
  uris,
  max,
  onRemove,
  onAdd,
  disabled,
}: SelectedPhotosGridProps) {
  const theme = useAppTheme();
  const styles = useThemedStyles(createStyles, theme);
  const canAdd = Boolean(onAdd) && uris.length < max && !disabled;

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>{i18n.t("import.selectedPhotos")}</Text>
        <Text style={styles.count}>
          {uris.length} / {max}
        </Text>
      </View>
      <View style={styles.grid}>
        {uris.map((uri, index) => (
          <View key={uri} style={styles.tile}>
            <Image
              source={{ uri }}
              style={styles.image}
              contentFit="cover"
              accessibilityLabel={i18n.t("import.photoLabel", { index: index + 1 })}
            />
            <View style={styles.indexBadge}>
              <Text style={styles.indexText}>{index + 1}</Text>
            </View>
            {disabled ? null : (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={i18n.t("import.removePhoto", { index: index + 1 })}
                onPress={() => onRemove(uri)}
                hitSlop={tokens.spacing.xs}
                style={styles.remove}
              >
                <MaterialCommunityIcons name="close" size={14} color="#FFFFFF" />
              </Pressable>
            )}
          </View>
        ))}
        {canAdd ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={i18n.t("import.addMorePhotos")}
            onPress={onAdd}
            style={({ pressed }) => [styles.tile, styles.addTile, pressed && styles.addPressed]}
          >
            <MaterialCommunityIcons
              name="plus"
              size={tokens.iconSize.lg}
              color={theme.colors.primary}
            />
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

const TILE = 92;

const createStyles = (theme: AppTheme) =>
  StyleSheet.create({
    container: {
      gap: tokens.spacing.md,
    },
    header: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
    },
    title: {
      ...tokens.typography.label,
      color: theme.colors.onSurface,
    },
    count: {
      ...tokens.typography.caption,
      color: theme.colors.onSurfaceVariant,
    },
    grid: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: tokens.spacing.sm,
    },
    tile: {
      width: TILE,
      height: TILE,
      borderRadius: tokens.radii.md,
      overflow: "hidden",
      backgroundColor: theme.colors.surfaceVariant,
    },
    image: {
      width: "100%",
      height: "100%",
    },
    indexBadge: {
      position: "absolute",
      left: tokens.spacing.xs,
      bottom: tokens.spacing.xs,
      minWidth: 20,
      paddingHorizontal: tokens.spacing.xs,
      borderRadius: tokens.radii.full,
      backgroundColor: "rgba(15, 23, 42, 0.7)",
      alignItems: "center",
    },
    indexText: {
      ...tokens.typography.caption,
      color: "#FFFFFF",
      fontWeight: "600",
    },
    remove: {
      position: "absolute",
      top: tokens.spacing.xs,
      right: tokens.spacing.xs,
      width: 24,
      height: 24,
      borderRadius: tokens.radii.full,
      backgroundColor: "rgba(15, 23, 42, 0.7)",
      alignItems: "center",
      justifyContent: "center",
    },
    addTile: {
      alignItems: "center",
      justifyContent: "center",
      borderWidth: 1,
      borderStyle: "dashed",
      borderColor: theme.colors.outline,
      backgroundColor: theme.colors.surface,
    },
    addPressed: {
      backgroundColor: theme.colors.surfaceVariant,
    },
  });
