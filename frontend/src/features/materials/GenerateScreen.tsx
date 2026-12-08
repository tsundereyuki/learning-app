import { type CreateMaterialParams, createMaterial } from "@/api/endpoints/materials";
import { getSource } from "@/api/endpoints/sources";
import type {
  ContentLanguage,
  Difficulty,
  Level,
  MaterialType,
  QuestionType,
  Source,
} from "@/api/types";
import { useAuth } from "@/auth/AuthProvider";
import { PrimaryButton } from "@/components/ui/Buttons";
import { ErrorState } from "@/components/ui/ErrorState";
import { ProgressSteps } from "@/components/ui/ProgressSteps";
import { Text, TextInput } from "@/components/ui/Typography";
import { useJob } from "@/features/sources/useJob";
import i18n from "@/i18n";
import { haptics } from "@/lib/haptics";
import { generateUuid } from "@/lib/uuid";
import { useAppTheme as useTheme } from "@/theme/useAppTheme";
import { useThemedStyles } from "@/theme/useThemedStyles";
import { router, useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { ScrollView, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { createStyles } from "./GenerateScreen.styles";

type SummaryLength = "short" | "medium" | "detailed";
type GenerateLevel = Level | "auto";
type MaterialOptions = NonNullable<CreateMaterialParams["options"]>;

const LANGUAGES: ContentLanguage[] = ["auto", "th", "en"];
const LEVELS: GenerateLevel[] = [
  "primary",
  "lower_secondary",
  "upper_secondary",
  "university",
  "general",
  "auto",
];
const SUMMARY_LENGTHS: SummaryLength[] = ["short", "medium", "detailed"];
const FLASHCARD_COUNTS = [5, 10, 15, 20, 25, 30, 40, 50];
const DIFFICULTIES: Difficulty[] = ["easy", "medium", "hard", "mixed"];
const QUESTION_TYPES: QuestionType[] = ["multiple_choice", "true_false", "short_answer"];

const SUMMARY_LENGTH_KEYS: Record<SummaryLength, string> = {
  short: "generate.lengthShort",
  medium: "generate.lengthMedium",
  detailed: "generate.lengthDetailed",
};

interface GenerateOptions {
  language: ContentLanguage;
  level: GenerateLevel;
  pageRange: { from: string; to: string };
  length: SummaryLength;
  count: number;
  quizCount: number;
  difficulty: Difficulty;
  questionTypes: QuestionType[];
}

function isMaterialType(value: string | undefined): value is MaterialType {
  return value === "summary" || value === "flashcards" || value === "quiz";
}

/** Returns a page range only when both ends are valid page numbers in order. */
function parsePageRange(range: GenerateOptions["pageRange"]): { from: number; to: number } | null {
  const from = Number.parseInt(range.from, 10);
  const to = Number.parseInt(range.to, 10);
  if (!Number.isInteger(from) || !Number.isInteger(to) || from < 1 || to < from) return null;
  return { from, to };
}

function buildMaterialOptions(type: MaterialType, options: GenerateOptions): MaterialOptions {
  const common: MaterialOptions = {
    language: options.language,
    level: options.level,
    pageRange: parsePageRange(options.pageRange),
  };
  switch (type) {
    case "summary":
      return { ...common, length: options.length };
    case "flashcards":
      return { ...common, count: options.count };
    case "quiz":
      return {
        ...common,
        count: options.quizCount,
        difficulty: options.difficulty,
        questionTypes: options.questionTypes,
      };
  }
}

function levelLabel(level: GenerateLevel): string {
  // Only the first word fits in a chip ("Primary School (Grades 1-6)" -> "Primary").
  return i18n.t(`enums.levels.${level}`).split(" ")[0];
}

export default function GenerateScreen() {
  const theme = useTheme();
  const styles = useThemedStyles(createStyles, theme);
  const { isAuthenticated, user } = useAuth();
  const params = useLocalSearchParams<{ id: string; type?: string }>();
  const sourceId = params.id;
  const type: MaterialType = isMaterialType(params.type) ? params.type : "summary";
  const [source, setSource] = useState<Source | null>(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [jobId, setJobId] = useState<string | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [options, setOptions] = useState<GenerateOptions>(() => ({
    language: user?.preferences?.contentLanguage ?? "auto",
    level: user?.preferences?.level ?? "general",
    pageRange: { from: "", to: "" },
    length: "medium",
    count: 15,
    quizCount: 10,
    difficulty: "mixed",
    questionTypes: [...QUESTION_TYPES],
  }));

  // Poll the generation job (1.5 s, backing off to 4 s after 30 s).
  const { job, isError: isJobError, error: jobQueryError, refetch: refetchJob } = useJob(jobId);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    getSource(sourceId)
      .then((result) => {
        if (!cancelled) setSource(result);
      })
      // The source card is informational; generation still works without it.
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [sourceId]);

  const updateOption = useCallback(
    <K extends keyof GenerateOptions>(key: K, value: GenerateOptions[K]) => {
      haptics.light();
      setOptions((prev) => ({ ...prev, [key]: value }));
    },
    [],
  );

  const toggleQuestionType = useCallback((questionType: QuestionType) => {
    haptics.light();
    setOptions((prev) => {
      const selected = prev.questionTypes.includes(questionType);
      // A quiz needs at least one question type.
      if (selected && prev.questionTypes.length === 1) return prev;
      return {
        ...prev,
        questionTypes: selected
          ? prev.questionTypes.filter((t) => t !== questionType)
          : [...prev.questionTypes, questionType],
      };
    });
  }, []);

  const handleGenerate = useCallback(async () => {
    if (generating) return;
    haptics.medium();
    setGenerating(true);
    setError(null);
    try {
      const res = await createMaterial({
        type,
        sourceId,
        options: buildMaterialOptions(type, options),
        idempotencyKey: generateUuid(),
      });
      setJobId(res.job.id);
    } catch (err) {
      setGenerating(false);
      setError(err);
      haptics.error();
    }
  }, [generating, type, sourceId, options]);

  // React to the polled job: open the material when it is ready, otherwise
  // surface the failure (the material id only exists once the job succeeded).
  useEffect(() => {
    if (!job || job.id !== jobId) return;

    if (job.status === "succeeded") {
      const materialId = job.result?.materialId;
      if (materialId) {
        haptics.success();
        router.replace(`/material/${materialId}`);
      } else {
        setGenerating(false);
        setError("errors.GENERIC_FALLBACK");
      }
    } else if (job.status === "failed" || job.status === "canceled") {
      setGenerating(false);
      // The raw server message is only shown for an unmapped error code
      // (contract 3.2 + i18n rules).
      const code = job.error?.code;
      setError(
        code && i18n.exists(`errors.${code}`)
          ? `errors.${code}`
          : (job.error?.message ?? "errors.GENERIC_FALLBACK"),
      );
      haptics.error();
    }
  }, [job, jobId]);

  if (!isAuthenticated) return null;

  if (loading) {
    return (
      <SafeAreaView style={[{ backgroundColor: theme.colors.background }, styles.container]}>
        <View style={styles.handle} />
        <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
          <Text style={[{ color: theme.colors.onSurfaceVariant }]}>{i18n.t("common.loading")}</Text>
        </View>
      </SafeAreaView>
    );
  }

  const renderChip = (key: string, label: string, selected: boolean, onPress: () => void) => (
    <TouchableOpacity
      key={key}
      style={[styles.chip, selected ? styles.chipActive : styles.chipInactive]}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected }}
    >
      <Text
        style={[
          styles.chipText,
          { color: selected ? theme.colors.surface : theme.colors.onSurface },
        ]}
      >
        {label}
      </Text>
    </TouchableOpacity>
  );

  const renderCountBar = (value: number, min: number, max: number) => (
    <View style={styles.sliderContainer}>
      <View style={styles.sliderLabel}>
        <Text style={[{ color: theme.colors.onSurfaceVariant, fontSize: 13 }]}>{min}</Text>
        <Text style={[{ color: theme.colors.onSurface }, styles.sliderValue]}>{value}</Text>
        <Text style={[{ color: theme.colors.onSurfaceVariant, fontSize: 13 }]}>{max}</Text>
      </View>
      <View
        style={{
          height: 4,
          backgroundColor: theme.colors.outlineVariant,
          borderRadius: 2,
          marginBottom: 8,
        }}
      >
        <View
          style={{
            height: "100%",
            width: `${((value - min) / (max - min)) * 100}%`,
            backgroundColor: theme.colors.primary,
            borderRadius: 2,
          }}
        />
      </View>
    </View>
  );

  return (
    <SafeAreaView style={[{ backgroundColor: theme.colors.background }, styles.container]}>
      <View style={styles.handle} />
      <View style={styles.header}>
        <Text style={[{ color: theme.colors.onSurface }, styles.headerTitle]}>
          {i18n.t("generate.title")}
        </Text>
        <TouchableOpacity
          style={styles.closeButton}
          onPress={() => router.back()}
          accessibilityLabel={i18n.t("common.close")}
        >
          <Text style={[{ color: theme.colors.onSurfaceVariant, fontSize: 20 }]}>✕</Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {source && (
          <View style={styles.sourceInfo}>
            <View style={styles.sourceIcon}>
              <Text style={[{ color: theme.colors.onSurface }, { fontSize: 22 }]}>📄</Text>
            </View>
            <View>
              <Text
                style={[styles.sourceTitle, { color: theme.colors.onSurface }]}
                numberOfLines={2}
              >
                {source.title}
              </Text>
              <Text style={[{ color: theme.colors.onSurface }, styles.sourceMeta]}>
                {i18n.t("source.pagesCount", { count: source.pageCount })} •{" "}
                {i18n.t(`enums.sourceKinds.${source.kind}`)}
              </Text>
            </View>
          </View>
        )}

        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.colors.onSurface }]}>
            {i18n.t("generate.language")}
          </Text>
          <View style={styles.chipRow}>
            {LANGUAGES.map((language) =>
              renderChip(
                language,
                i18n.t(`enums.contentLanguages.${language}`),
                options.language === language,
                () => updateOption("language", language),
              ),
            )}
          </View>
        </View>

        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.colors.onSurface }]}>
            {i18n.t("generate.level")}
          </Text>
          <View style={styles.chipRow}>
            {LEVELS.map((level) =>
              renderChip(level, levelLabel(level), options.level === level, () =>
                updateOption("level", level),
              ),
            )}
          </View>
        </View>

        {source && source.pageCount > 1 && (
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: theme.colors.onSurface }]}>
              {i18n.t("generate.pageRange")}
            </Text>
            <View style={styles.rangeRow}>
              <TextInput
                style={[{ color: theme.colors.onSurface }, styles.rangeInput]}
                placeholder={i18n.t("generate.pageFrom")}
                value={options.pageRange.from}
                onChangeText={(from: string) =>
                  setOptions((prev) => ({ ...prev, pageRange: { ...prev.pageRange, from } }))
                }
                keyboardType="numeric"
                placeholderTextColor={theme.colors.onSurfaceVariant}
              />
              <Text style={[{ color: theme.colors.onSurface }, styles.rangeSeparator]}>-</Text>
              <TextInput
                style={[{ color: theme.colors.onSurface }, styles.rangeInput]}
                placeholder={i18n.t("generate.pageTo")}
                value={options.pageRange.to}
                onChangeText={(to: string) =>
                  setOptions((prev) => ({ ...prev, pageRange: { ...prev.pageRange, to } }))
                }
                keyboardType="numeric"
                placeholderTextColor={theme.colors.onSurfaceVariant}
              />
            </View>
          </View>
        )}

        {type === "summary" && (
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: theme.colors.onSurface }]}>
              {i18n.t("generate.summaryLength")}
            </Text>
            <View style={styles.chipRow}>
              {SUMMARY_LENGTHS.map((length) =>
                renderChip(
                  length,
                  i18n.t(SUMMARY_LENGTH_KEYS[length]),
                  options.length === length,
                  () => updateOption("length", length),
                ),
              )}
            </View>
          </View>
        )}

        {type === "flashcards" && (
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: theme.colors.onSurface }]}>
              {i18n.t("generate.flashcardCount", { count: options.count })}
            </Text>
            {renderCountBar(options.count, 5, 50)}
            <View style={styles.chipRow}>
              {FLASHCARD_COUNTS.map((count) =>
                renderChip(String(count), String(count), options.count === count, () =>
                  updateOption("count", count),
                ),
              )}
            </View>
          </View>
        )}

        {type === "quiz" && (
          <>
            <View style={styles.section}>
              <Text style={[styles.sectionTitle, { color: theme.colors.onSurface }]}>
                {i18n.t("generate.quizCount", { count: options.quizCount })}
              </Text>
              {renderCountBar(options.quizCount, 3, 30)}
            </View>

            <View style={styles.section}>
              <Text style={[styles.sectionTitle, { color: theme.colors.onSurface }]}>
                {i18n.t("generate.difficulty")}
              </Text>
              <View style={styles.chipRow}>
                {DIFFICULTIES.map((difficulty) =>
                  renderChip(
                    difficulty,
                    i18n.t(`enums.difficulties.${difficulty}`),
                    options.difficulty === difficulty,
                    () => updateOption("difficulty", difficulty),
                  ),
                )}
              </View>
            </View>

            <View style={styles.section}>
              <Text style={[styles.sectionTitle, { color: theme.colors.onSurface }]}>
                {i18n.t("generate.questionTypes")}
              </Text>
              <View style={styles.chipRow}>
                {QUESTION_TYPES.map((questionType) =>
                  renderChip(
                    questionType,
                    i18n.t(`enums.questionTypes.${questionType}`),
                    options.questionTypes.includes(questionType),
                    () => toggleQuestionType(questionType),
                  ),
                )}
              </View>
            </View>
          </>
        )}

        {error ? (
          <ErrorState error={error} onRetry={handleGenerate} style={{ marginBottom: 16 }} />
        ) : null}

        <PrimaryButton
          label={generating ? i18n.t("generate.inProgressTitle") : i18n.t("generate.submit")}
          style={{ ...styles.generateButton, ...(generating && styles.generateButtonDisabled) }}
          onPress={handleGenerate}
          disabled={generating}
          loading={generating}
          accessibilityLabel={i18n.t("generate.submit")}
          testID="generate-submit"
        />
      </ScrollView>

      {generating && jobId && (
        <View style={styles.generatingOverlay}>
          {isJobError ? (
            <ErrorState error={jobQueryError} onRetry={() => void refetchJob()} />
          ) : (
            <>
              <ProgressSteps
                stage={job?.stage ?? "preparing_context"}
                progress={job?.progress ?? 0}
                detail={job?.detail ?? null}
                type="generate"
              />
              <Text style={[{ color: theme.colors.onSurface }, styles.generatingTitle]}>
                {i18n.t("generate.inProgressTitle")}
              </Text>
            </>
          )}
        </View>
      )}
    </SafeAreaView>
  );
}
