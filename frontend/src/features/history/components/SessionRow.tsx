import type { StudySession } from "@/api/types";
import { Text } from "@/components/ui/Typography";
import { IconTile, RowCard } from "@/features/library/components/ListPrimitives";
import { materialTypeIconName, materialTypeTone } from "@/features/library/itemIcons";
import { currentLocale, joinMeta } from "@/features/library/itemMeta";
import i18n from "@/i18n";
import { formatDate } from "@/lib/format";
import { tokens } from "@/theme/tokens";
import { useAppTheme } from "@/theme/useAppTheme";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { StyleSheet, View } from "react-native";

/**
 * Session score as a whole percentage. The API reports a 0..1 fraction
 * (`study_sessions.score`); values above 1 are treated as already-percent.
 */
export function scorePercent(score: number): number {
  return Math.round(score <= 1 ? score * 100 : score);
}

export function SessionRow({ session, onPress }: { session: StudySession; onPress: () => void }) {
  const theme = useAppTheme();
  const mode = i18n.t(`enums.materialTypes.${session.mode}`);
  const date = formatDate(session.startedAt, currentLocale(), {
    hour: "2-digit",
    minute: "2-digit",
  });
  const completed = session.status === "completed";
  const hasScore = completed && typeof session.score === "number";
  const meta = joinMeta([
    date,
    i18n.t("history.answered", { answered: session.itemsAnswered, total: session.itemsTotal }),
  ]);

  return (
    <RowCard
      onPress={onPress}
      accessibilityLabel={joinMeta([
        i18n.t("history.openSession", { mode, date }),
        hasScore ? i18n.t("history.scoreText", { score: scorePercent(session.score ?? 0) }) : null,
        completed ? i18n.t("history.completed") : i18n.t("history.inProgress"),
      ])}
      testID={`history-session-${session.id}`}
    >
      <IconTile icon={materialTypeIconName(session.mode)} tone={materialTypeTone(session.mode)} />
      <View style={styles.body}>
        <Text variant="bodyStrong" numberOfLines={1}>
          {mode}
        </Text>
        <Text variant="caption" tone="muted" numberOfLines={1}>
          {meta}
        </Text>
        {!completed ? (
          <Text variant="caption" tone="warning">
            {i18n.t("history.inProgress")}
          </Text>
        ) : null}
      </View>
      {hasScore ? (
        <View style={styles.score}>
          <Text variant="title" tone="primary">
            {`${scorePercent(session.score ?? 0)}%`}
          </Text>
          <Text variant="caption" tone="muted">
            {i18n.t("history.scoreLabel")}
          </Text>
        </View>
      ) : (
        <MaterialCommunityIcons name="chevron-right" size={20} color={theme.colors.outline} />
      )}
    </RowCard>
  );
}

const styles = StyleSheet.create({
  body: { flex: 1, minWidth: 0, gap: tokens.spacing.xxs },
  score: { alignItems: "flex-end" },
});
