import { localizeError } from "@/api/errors";
import { PrimaryButton } from "@/components/ui/Buttons";
import { Text } from "@/components/ui/Typography";
import i18n from "@/i18n";
import { tokens } from "@/theme/tokens";
import { type AppTheme, useAppTheme } from "@/theme/useAppTheme";
import { useThemedStyles } from "@/theme/useThemedStyles";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Pressable, StyleSheet, View } from "react-native";
import { type UploadPhase, uploadPhaseLabel, uploadPhaseProgress } from "../hooks/useSourceUpload";
import { Notice } from "./Notice";

interface UploadFooterProps {
  phase: UploadPhase;
  error: unknown;
  disabled: boolean;
  hint?: string;
  onSubmit: () => void;
  onCancel: () => void;
}

/** Sticky footer of the upload screens: error, progress and the submit button. */
export function UploadFooter({
  phase,
  error,
  disabled,
  hint,
  onSubmit,
  onCancel,
}: UploadFooterProps) {
  const theme = useAppTheme();
  const styles = useThemedStyles(createStyles, theme);
  const busy = phase.kind !== "idle";
  const progress = uploadPhaseProgress(phase);

  return (
    <View style={styles.container}>
      {error && !busy ? (
        <Notice tone="error" title={i18n.t("upload.failedTitle")} message={localizeError(error)} />
      ) : null}

      {busy ? (
        <View
          style={styles.progressBlock}
          accessible
          accessibilityRole="progressbar"
          accessibilityLabel={uploadPhaseLabel(phase)}
          accessibilityValue={{ min: 0, max: 100, now: Math.round(progress * 100) }}
        >
          <View style={styles.progressHeader}>
            <Text style={styles.progressLabel}>{uploadPhaseLabel(phase)}</Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={i18n.t("common.cancel")}
              onPress={onCancel}
              hitSlop={tokens.spacing.sm}
              style={styles.cancel}
            >
              <MaterialCommunityIcons
                name="close"
                size={tokens.iconSize.sm}
                color={theme.colors.onSurfaceVariant}
              />
              <Text style={styles.cancelLabel}>{i18n.t("common.cancel")}</Text>
            </Pressable>
          </View>
          <View style={styles.track}>
            <View style={[styles.fill, { width: `${Math.max(4, progress * 100)}%` }]} />
          </View>
        </View>
      ) : hint ? (
        <Text style={styles.hint}>{hint}</Text>
      ) : null}

      <PrimaryButton
        label={i18n.t("review.submit")}
        onPress={onSubmit}
        disabled={disabled || busy}
        loading={busy}
        accessibilityLabel={i18n.t("review.submit")}
        icon={
          busy ? undefined : (
            <MaterialCommunityIcons
              name="arrow-up-circle-outline"
              size={tokens.iconSize.md}
              color={disabled ? theme.colors.onSurfaceVariant : theme.colors.onPrimary}
            />
          )
        }
      />
    </View>
  );
}

const createStyles = (theme: AppTheme) =>
  StyleSheet.create({
    container: {
      gap: tokens.spacing.md,
      paddingHorizontal: tokens.layout.screenPadding,
      paddingTop: tokens.spacing.md,
      paddingBottom: tokens.spacing.lg,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: theme.colors.outlineVariant,
      backgroundColor: theme.colors.background,
    },
    progressBlock: {
      gap: tokens.spacing.sm,
    },
    progressHeader: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
    },
    progressLabel: {
      ...tokens.typography.label,
      color: theme.colors.onSurface,
      flex: 1,
    },
    cancel: {
      flexDirection: "row",
      alignItems: "center",
      gap: tokens.spacing.xs,
    },
    cancelLabel: {
      ...tokens.typography.caption,
      color: theme.colors.onSurfaceVariant,
    },
    track: {
      height: 6,
      borderRadius: tokens.radii.full,
      backgroundColor: theme.colors.surfaceVariant,
      overflow: "hidden",
    },
    fill: {
      height: "100%",
      borderRadius: tokens.radii.full,
      backgroundColor: theme.colors.primary,
    },
    hint: {
      ...tokens.typography.caption,
      color: theme.colors.onSurfaceVariant,
      textAlign: "center",
    },
  });
