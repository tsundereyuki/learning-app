import { Text } from "@/components/ui/Typography";
import { tokens } from "@/theme/tokens";
import { useAppTheme } from "@/theme/useAppTheme";
import { StyleSheet, View } from "react-native";

export interface StatTile {
  key: string;
  label: string;
  value: number;
  /** Accent color of the small indicator dot. */
  color: string;
}

/** Row of equally sized count tiles (verdicts or card ratings). */
export function StatTiles({ tiles }: { tiles: StatTile[] }) {
  const { colors } = useAppTheme();
  return (
    <View style={styles.row}>
      {tiles.map((tile) => (
        <View
          key={tile.key}
          accessible
          accessibilityLabel={`${tile.label}: ${tile.value}`}
          style={[
            styles.tile,
            { backgroundColor: colors.surface, borderColor: colors.outlineVariant },
          ]}
          testID={`stat-${tile.key}`}
        >
          <Text style={[styles.value, { color: colors.onSurface }]}>{tile.value}</Text>
          <View style={styles.labelRow}>
            <View style={[styles.dot, { backgroundColor: tile.color }]} />
            <Text style={[styles.label, { color: colors.onSurfaceVariant }]} numberOfLines={1}>
              {tile.label}
            </Text>
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    gap: 8,
  },
  tile: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 10,
    borderRadius: tokens.radii.md,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    gap: 4,
  },
  value: {
    fontSize: 20,
    fontWeight: "700",
  },
  labelRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    maxWidth: "100%",
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  label: {
    fontSize: 12,
    flexShrink: 1,
  },
});
