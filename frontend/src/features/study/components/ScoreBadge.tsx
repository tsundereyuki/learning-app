import { Text } from "@/components/ui/Typography";
import i18n from "@/i18n";
import { useAppTheme } from "@/theme/useAppTheme";
import { StyleSheet, View } from "react-native";
import { scoreTier } from "../studyScore";

/** Large circular percentage with a short verdict line underneath. */
export function ScoreBadge({ percent }: { percent: number }) {
  const { colors } = useAppTheme();
  const tier = scoreTier(percent);
  const accent = tier === "high" ? colors.success : tier === "mid" ? colors.warning : colors.error;
  return (
    <View
      style={styles.container}
      accessible
      accessibilityLabel={i18n.t("study.scoreLabel", { score: percent })}
    >
      <View style={[styles.ring, { borderColor: accent }]}>
        <Text style={[styles.value, { color: colors.onSurface }]} testID="study-score">
          {`${percent}%`}
        </Text>
      </View>
      <Text style={[styles.tier, { color: colors.onSurface }]}>
        {i18n.t(`study.scoreTier.${tier}`)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    gap: 12,
  },
  ring: {
    width: 128,
    height: 128,
    borderRadius: 64,
    borderWidth: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  value: {
    fontSize: 32,
    fontWeight: "700",
  },
  tier: {
    fontSize: 17,
    fontWeight: "600",
  },
});
