import { Text } from "@/components/ui/Typography";
import i18n from "@/i18n";
import { useAppTheme } from "@/theme/useAppTheme";
import { ActivityIndicator, StyleSheet, View } from "react-native";

/** Centered spinner with an optional caption, used for full-screen loading. */
export function LoadingView({ label }: { label?: string }) {
  const { colors } = useAppTheme();
  const caption = label ?? i18n.t("common.loading");
  return (
    <View style={styles.container} accessibilityRole="progressbar" accessibilityLabel={caption}>
      <ActivityIndicator size="large" color={colors.primary} />
      <Text style={[styles.label, { color: colors.onSurfaceVariant }]}>{caption}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
    gap: 12,
  },
  label: {
    fontSize: 14,
    textAlign: "center",
  },
});
