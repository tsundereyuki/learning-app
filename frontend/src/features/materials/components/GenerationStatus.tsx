import type { Job, MaterialType } from "@/api/types";
import { PrimaryButton, SecondaryButton } from "@/components/ui/Buttons";
import { ErrorState } from "@/components/ui/ErrorState";
import { ProgressSteps } from "@/components/ui/ProgressSteps";
import { Text } from "@/components/ui/Typography";
import i18n from "@/i18n";
import { type AppTheme, useAppTheme } from "@/theme/useAppTheme";
import { useThemedStyles } from "@/theme/useThemedStyles";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import type { GeneratePhase } from "../useGenerateMaterial";
import { MaterialTypeIcon } from "./MaterialTypeIcon";

interface GenerationStatusProps {
  type: MaterialType;
  phase: Exclude<GeneratePhase, "idle">;
  job: Job | null;
  error: unknown;
  pollError: unknown;
  onRetry: () => void;
  onRetryPoll: () => void;
  onEditOptions: () => void;
  onLeave: () => void;
}

/** Progress (or failure) view that replaces the form while a job runs. */
export function GenerationStatus({
  type,
  phase,
  job,
  error,
  pollError,
  onRetry,
  onRetryPoll,
  onEditOptions,
  onLeave,
}: GenerationStatusProps) {
  const theme = useAppTheme();
  const styles = useThemedStyles(createStyles, theme);

  if (phase === "failed") {
    return (
      <View style={styles.container} testID="generate-failed">
        <ErrorState error={error} onRetry={onRetry} />
        <SecondaryButton
          label={i18n.t("generate.editOptions")}
          onPress={onEditOptions}
          style={styles.secondaryAction}
        />
      </View>
    );
  }

  return (
    <View style={styles.container} testID="generate-progress">
      <View style={styles.header}>
        <MaterialTypeIcon type={type} size={56} />
        <Text accessibilityRole="header" style={styles.title}>
          {i18n.t(`generate.inProgress.${type}`)}
        </Text>
        <Text style={styles.subtitle}>{i18n.t("generate.inProgressHint")}</Text>
      </View>

      {pollError ? (
        <ErrorState error={pollError} onRetry={onRetryPoll} />
      ) : phase === "submitting" || !job ? (
        <ActivityIndicator size="large" color={theme.colors.primary} style={styles.spinner} />
      ) : (
        <ProgressSteps
          stage={job.stage ?? "preparing_context"}
          progress={job.progress ?? 0}
          detail={job.detail ?? null}
          type="generate"
        />
      )}

      <PrimaryButton
        label={i18n.t("generate.continueInBackground")}
        onPress={onLeave}
        style={styles.secondaryAction}
        testID="generate-leave"
      />
    </View>
  );
}

const createStyles = (theme: AppTheme) =>
  StyleSheet.create({
    container: {
      flex: 1,
      paddingHorizontal: 20,
      paddingVertical: 24,
      justifyContent: "center",
    },
    header: {
      alignItems: "center",
      marginBottom: 24,
      gap: 10,
    },
    title: {
      fontSize: 20,
      fontWeight: "700",
      textAlign: "center",
      color: theme.colors.onSurface,
      marginTop: 6,
    },
    subtitle: {
      fontSize: 14,
      lineHeight: 21,
      textAlign: "center",
      color: theme.colors.onSurfaceVariant,
      maxWidth: 320,
    },
    spinner: {
      marginVertical: 24,
    },
    secondaryAction: {
      marginTop: 20,
    },
  });
