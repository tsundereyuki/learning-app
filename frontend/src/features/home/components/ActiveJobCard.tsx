import type { Job } from "@/api/types";
import { ProgressSteps } from "@/components/ui/ProgressSteps";
import { Text } from "@/components/ui/Typography";
import { IconTile, RowCard, StatusBadge } from "@/features/library/components/ListPrimitives";
import { jobTypeIconName } from "@/features/library/itemIcons";
import i18n from "@/i18n";
import { tokens } from "@/theme/tokens";
import { StyleSheet, View } from "react-native";

export function ActiveJobCard({ job, onPress }: { job: Job; onPress: () => void }) {
  const title = i18n.t(`enums.jobTypes.${job.type}`);
  const status = i18n.t(`enums.jobStatuses.${job.status}`);
  return (
    <RowCard
      onPress={onPress}
      accessibilityLabel={`${title}, ${status}, ${Math.round(job.progress)}%`}
      style={styles.card}
      testID={`home-job-${job.id}`}
    >
      <View style={styles.header}>
        <IconTile icon={jobTypeIconName(job.type)} tone="primary" size={36} />
        <Text variant="bodyStrong" style={styles.title} numberOfLines={1}>
          {title}
        </Text>
        <StatusBadge status={job.status} label={status} />
      </View>
      {job.status === "failed" ? (
        <Text variant="bodySmall" tone="error">
          {i18n.t("home.jobFailed")}
        </Text>
      ) : (
        <ProgressSteps
          stage={job.stage}
          progress={job.progress}
          type={job.type === "source_processing" ? "source_processing" : "generate"}
          detail={job.detail}
        />
      )}
    </RowCard>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: "column", alignItems: "stretch", gap: tokens.spacing.md },
  header: { flexDirection: "row", alignItems: "center", gap: tokens.spacing.md },
  title: { flex: 1 },
});
