import { localizeErrorBody } from "@/api/errors";
import type { ExtractionWarning, Job, Source } from "@/api/types";
import { PrimaryButton } from "@/components/ui/Buttons";
import { ProgressSteps } from "@/components/ui/ProgressSteps";
import { Text } from "@/components/ui/Typography";
import i18n from "@/i18n";
import { tokens } from "@/theme/tokens";
import { type AppTheme, useAppTheme } from "@/theme/useAppTheme";
import { useThemedStyles } from "@/theme/useThemedStyles";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { StyleSheet, View } from "react-native";
import { type IconName, extractionQualityColors } from "../sourceDisplay";
import { Notice } from "./Notice";
import { SectionCard } from "./SectionCard";
import { StatusBadge } from "./StatusBadge";

/** Translated at render time so a language switch is picked up. */
export function warningMessage(warning: ExtractionWarning): string {
  const key = `enums.warnings.${warning.code}`;
  return i18n.exists(key) ? i18n.t(key) : warning.message;
}

function formatCount(value: number): string {
  return Math.max(0, Math.round(value)).toLocaleString(i18n.language === "th" ? "th-TH" : "en-US");
}

/** Live extraction progress while the source is queued or processing. */
export function ProcessingSection({ source, job }: { source: Source; job: Job | undefined }) {
  const theme = useAppTheme();
  const styles = useThemedStyles(createStyles, theme);
  const fallbackStage = source.extraction?.method === "vision_ocr" ? "ocr" : "extracting_text";
  return (
    <SectionCard title={i18n.t("source.processingTitle")}>
      <Text style={styles.muted}>{i18n.t("source.processingDesc")}</Text>
      <ProgressSteps
        stage={job?.stage ?? (source.status === "queued" ? null : fallbackStage)}
        progress={job?.progress ?? 0}
        detail={job?.detail ?? null}
        type="source_processing"
      />
    </SectionCard>
  );
}

/** Failure reason with a retry button. */
export function FailedSection({
  source,
  retrying,
  onRetry,
}: {
  source: Source;
  retrying: boolean;
  onRetry: () => void;
}) {
  const message = source.error
    ? localizeErrorBody(source.error)
    : i18n.t("errors.EXTRACTION_FAILED");
  return (
    <Notice tone="error" title={i18n.t("source.extractionFailed")} message={message}>
      <PrimaryButton
        label={i18n.t("source.retryProcessing")}
        onPress={onRetry}
        loading={retrying}
        disabled={retrying}
        style={{ marginTop: tokens.spacing.md, alignSelf: "flex-start" }}
        accessibilityLabel={i18n.t("source.retryProcessing")}
      />
    </Notice>
  );
}

/** What was extracted: quality, counts, partial pages and warnings. */
export function ExtractionSection({ source }: { source: Source }) {
  const theme = useAppTheme();
  const styles = useThemedStyles(createStyles, theme);
  const extraction = source.extraction;
  const quality = extraction?.quality;
  const warnings = extraction?.warnings ?? [];
  const pagesFailed = extraction?.pagesFailed ?? [];
  const partial = source.status === "partial";

  return (
    <SectionCard
      title={partial ? i18n.t("source.extractionPartial") : i18n.t("source.extractionSuccess")}
      accessory={
        quality ? (
          <StatusBadge
            label={i18n.t(`enums.extractionQuality.${quality}`)}
            colors={extractionQualityColors(theme, quality)}
          />
        ) : null
      }
    >
      <View style={styles.stats}>
        <Stat
          icon="file-document-multiple-outline"
          label={i18n.t("source.statPages")}
          value={`${formatCount(extraction?.pagesExtracted ?? 0)} / ${formatCount(
            extraction?.pagesTotal ?? source.pageCount,
          )}`}
        />
        <Stat
          icon="format-text"
          label={i18n.t("source.statCharacters")}
          value={formatCount(source.charCount)}
        />
      </View>

      {partial ? <Notice tone="warning" message={i18n.t("source.partialNotice")} /> : null}

      {pagesFailed.length > 0 ? (
        <Text style={styles.muted}>
          {i18n.t("source.failedPages", { pages: pagesFailed.join(", ") })}
        </Text>
      ) : null}

      {warnings.length > 0 ? (
        <View style={styles.warnings}>
          {warnings.map((warning, index) => (
            <View key={`${warning.code}-${warning.page ?? "all"}-${index}`} style={styles.warning}>
              <MaterialCommunityIcons
                name="alert-outline"
                size={tokens.iconSize.sm}
                color={theme.colors.warning}
                style={styles.warningIcon}
              />
              <Text style={styles.warningText}>
                {warningMessage(warning)}
                {warning.page ? ` ${i18n.t("source.onPage", { page: warning.page })}` : ""}
              </Text>
            </View>
          ))}
        </View>
      ) : null}
    </SectionCard>
  );
}

function Stat({
  icon,
  label,
  value,
}: {
  icon: IconName;
  label: string;
  value: string;
}) {
  const theme = useAppTheme();
  const styles = useThemedStyles(createStyles, theme);
  return (
    <View style={styles.stat}>
      <MaterialCommunityIcons
        name={icon}
        size={tokens.iconSize.md}
        color={theme.colors.onSurfaceVariant}
      />
      <View style={styles.statBody}>
        <Text style={styles.statValue}>{value}</Text>
        <Text style={styles.statLabel}>{label}</Text>
      </View>
    </View>
  );
}

const createStyles = (theme: AppTheme) =>
  StyleSheet.create({
    muted: {
      ...tokens.typography.bodySmall,
      color: theme.colors.onSurfaceVariant,
    },
    stats: {
      flexDirection: "row",
      gap: tokens.spacing.md,
    },
    stat: {
      flex: 1,
      flexDirection: "row",
      alignItems: "center",
      gap: tokens.spacing.sm,
      padding: tokens.spacing.md,
      borderRadius: tokens.radii.md,
      backgroundColor: theme.colors.surfaceVariant,
    },
    statBody: {
      flex: 1,
    },
    statValue: {
      ...tokens.typography.bodyStrong,
      color: theme.colors.onSurface,
    },
    statLabel: {
      ...tokens.typography.caption,
      color: theme.colors.onSurfaceVariant,
    },
    warnings: {
      gap: tokens.spacing.sm,
    },
    warning: {
      flexDirection: "row",
      alignItems: "flex-start",
      gap: tokens.spacing.sm,
    },
    warningIcon: {
      marginTop: 2,
    },
    warningText: {
      ...tokens.typography.bodySmall,
      color: theme.colors.onSurface,
      flex: 1,
    },
  });
