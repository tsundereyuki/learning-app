import { Text } from "@/components/ui/Typography";
import { useAppTheme } from "@/theme/useAppTheme";
import { StyleSheet, View } from "react-native";

interface StudyProgressBarProps {
  /** Items completed so far. */
  completed: number;
  total: number;
  label: string;
}

/** Thin progress track with a caption ("Card 3 of 10"). */
export function StudyProgressBar({ completed, total, label }: StudyProgressBarProps) {
  const { colors } = useAppTheme();
  const ratio = total > 0 ? Math.min(1, Math.max(0, completed / total)) : 0;
  return (
    <View style={styles.container}>
      <Text style={[styles.label, { color: colors.onSurfaceVariant }]}>{label}</Text>
      <View
        style={[styles.track, { backgroundColor: colors.surfaceVariant }]}
        accessibilityRole="progressbar"
        accessibilityLabel={label}
        accessibilityValue={{ min: 0, max: total, now: completed }}
      >
        <View
          style={[styles.fill, { backgroundColor: colors.primary, width: `${ratio * 100}%` }]}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 20,
    paddingTop: 4,
    paddingBottom: 12,
    gap: 8,
  },
  label: {
    fontSize: 13,
    fontWeight: "500",
  },
  track: {
    height: 6,
    borderRadius: 3,
    overflow: "hidden",
  },
  fill: {
    height: "100%",
    borderRadius: 3,
  },
});
