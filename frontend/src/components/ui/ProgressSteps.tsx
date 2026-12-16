import { Text } from "@/components/ui/Typography";
import { tokens } from "@/theme/tokens";
import { useAppTheme } from "@/theme/useAppTheme";
import { useTranslation } from "react-i18next";
import { ActivityIndicator, type StyleProp, StyleSheet, View, type ViewStyle } from "react-native";
import { Icon } from "./Icon";
import { ProgressBar } from "./ProgressBar";

export const SOURCE_STAGES = [
  "validating",
  "normalizing_images",
  "extracting_text",
  "ocr",
  "chunking",
  "finalizing",
] as const;

export const GENERATE_STAGES = [
  "preparing_context",
  "generating",
  "validating_output",
  "saving",
] as const;

type StepState = "done" | "current" | "pending";

interface ProgressStepsProps {
  stage: string | null;
  /** Overall progress, 0..100. */
  progress: number;
  type?: "source_processing" | "generate";
  detail?: { page?: number; pagesTotal?: number } | null;
  style?: StyleProp<ViewStyle>;
}

/**
 * The pipeline stage index of `stage`. `null` (queued, nothing reported yet)
 * points at the first stage; an unknown stage highlights no step.
 */
export function stageIndex(stages: readonly string[], stage: string | null): number {
  return stage ? stages.indexOf(stage) : 0;
}

/** Progress of a background job as a bar plus a checklist of its stages. */
export function ProgressSteps({
  stage,
  progress,
  type = "source_processing",
  detail,
  style,
}: ProgressStepsProps) {
  const { colors } = useAppTheme();
  const { t, i18n } = useTranslation();
  const stages: readonly string[] = type === "source_processing" ? SOURCE_STAGES : GENERATE_STAGES;
  const clampedProgress = Number.isFinite(progress) ? Math.min(Math.max(progress, 0), 100) : 0;
  const finished = clampedProgress >= 100;
  const currentStageIndex = stageIndex(stages, stage);
  const percent = Math.round(clampedProgress);

  const stateOf = (index: number): StepState =>
    finished || index < currentStageIndex
      ? "done"
      : index === currentStageIndex
        ? "current"
        : "pending";

  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: percent }}
      style={[
        styles.container,
        { backgroundColor: colors.surface, borderColor: colors.outlineVariant },
        style,
      ]}
    >
      <View style={styles.header}>
        <Text variant="title" tone="primary">
          {`${percent}%`}
        </Text>
        {detail?.page && detail.pagesTotal ? (
          <Text variant="bodySmall" tone="muted">
            {t("ui.progressDetail", { page: detail.page, total: detail.pagesTotal })}
          </Text>
        ) : null}
      </View>

      <ProgressBar value={clampedProgress / 100} decorative style={styles.bar} />

      <View style={styles.stepsList}>
        {stages.map((stg, index) => {
          const state = stateOf(index);
          const stageKey = `enums.stages.${stg}`;
          const label = i18n.exists(stageKey) ? t(stageKey) : stg;

          return (
            <View key={stg} style={styles.stepRow} testID={`progress-step-${stg}`}>
              <View
                testID={state === "done" ? "progress-step-done" : undefined}
                style={[
                  styles.marker,
                  state === "done"
                    ? { backgroundColor: colors.primary, borderColor: colors.primary }
                    : state === "current"
                      ? { borderColor: colors.primary }
                      : { borderColor: colors.outlineVariant },
                ]}
              >
                {state === "done" ? (
                  <Icon name="check" size={14} color={colors.onPrimary} />
                ) : state === "current" ? (
                  <ActivityIndicator size="small" color={colors.primary} style={styles.spinner} />
                ) : null}
              </View>
              <Text
                variant={state === "current" ? "label" : "bodySmall"}
                style={{
                  color:
                    state === "current"
                      ? colors.onSurface
                      : state === "done"
                        ? colors.onSurfaceVariant
                        : colors.outline,
                }}
              >
                {label}
              </Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: tokens.spacing.xl,
    borderRadius: tokens.radii.lg,
    borderWidth: 1,
    marginVertical: tokens.spacing.md,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "baseline",
    marginBottom: tokens.spacing.sm,
  },
  bar: { marginBottom: tokens.spacing.lg },
  stepsList: { gap: tokens.spacing.md },
  stepRow: { flexDirection: "row", alignItems: "center", gap: tokens.spacing.md },
  marker: {
    width: 22,
    height: 22,
    borderRadius: tokens.radii.full,
    borderWidth: 1.5,
    alignItems: "center",
    justifyContent: "center",
  },
  spinner: { transform: [{ scale: 0.6 }] },
});
