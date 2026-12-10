import type { Job } from "@/api/types";
import { Text } from "@/components/ui/Typography";
import {
  IconTile,
  RowAction,
  RowCard,
  StatusBadge,
} from "@/features/library/components/ListPrimitives";
import { jobTypeIconName } from "@/features/library/itemIcons";
import { currentLocale, joinMeta } from "@/features/library/itemMeta";
import i18n from "@/i18n";
import { formatDate } from "@/lib/format";
import { tokens } from "@/theme/tokens";
import { StyleSheet, View } from "react-native";

interface JobRowProps {
  job: Job;
  onPress: () => void;
  onRetry: () => void;
  retrying: boolean;
}

export function JobRow({ job, onPress, onRetry, retrying }: JobRowProps) {
  const title = i18n.t(`enums.jobTypes.${job.type}`);
  const status = i18n.t(`enums.jobStatuses.${job.status}`);
  const failed = job.status === "failed";
  const stage =
    !failed && job.stage ? i18n.t(`enums.stages.${job.stage}`, { defaultValue: "" }) : null;
  const meta = joinMeta([
    stage,
    !failed && job.progress > 0 ? `${Math.round(job.progress)}%` : null,
    formatDate(job.createdAt, currentLocale()),
  ]);

  return (
    <RowCard
      onPress={onPress}
      accessibilityLabel={`${title}, ${status}, ${meta}`}
      testID={`history-job-${job.id}`}
    >
      <IconTile icon={jobTypeIconName(job.type)} tone={failed ? "error" : "primary"} />
      <View style={styles.body}>
        <Text variant="bodyStrong" numberOfLines={1}>
          {title}
        </Text>
        <Text variant="caption" tone="muted" numberOfLines={1}>
          {meta}
        </Text>
        <View style={styles.badge}>
          <StatusBadge status={job.status} label={status} />
        </View>
      </View>
      {failed ? (
        <RowAction
          icon="refresh"
          onPress={onRetry}
          busy={retrying}
          accessibilityLabel={i18n.t("common.retry")}
          testID={`history-job-retry-${job.id}`}
        />
      ) : null}
    </RowCard>
  );
}

const styles = StyleSheet.create({
  body: { flex: 1, minWidth: 0, gap: tokens.spacing.xxs },
  badge: { flexDirection: "row", marginTop: tokens.spacing.xs },
});
