import { getSource } from "@/api/endpoints/sources";
import type { MaterialType, QuestionType, Source } from "@/api/types";
import { useAuth } from "@/auth/AuthProvider";
import { PrimaryButton } from "@/components/ui/Buttons";
import { Text, TextInput } from "@/components/ui/Typography";
import i18n from "@/i18n";
import { tokens } from "@/theme/tokens";
import { type AppTheme, useAppTheme } from "@/theme/useAppTheme";
import { useThemedStyles } from "@/theme/useThemedStyles";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { GenerationStatus } from "./components/GenerationStatus";
import { LoadingView } from "./components/LoadingView";
import {
  ChipGroup,
  CountStepper,
  OptionGroup,
  SegmentedControl,
} from "./components/OptionControls";
import { ScreenHeader } from "./components/ScreenHeader";
import { SourceSummaryCard } from "./components/SourceSummaryCard";
import {
  COUNT_LIMITS,
  DIFFICULTIES,
  type GenerateOptions,
  LANGUAGES,
  LEVELS,
  MATERIAL_TYPES,
  QUESTION_TYPES,
  SUMMARY_LENGTHS,
  buildMaterialOptions,
  defaultGenerateOptions,
  isMaterialType,
  validatePageRange,
} from "./generateOptions";
import { materialTypeIconName } from "./materialDisplay";
import { goBackOr } from "./navigation";
import { useGenerateMaterial } from "./useGenerateMaterial";

const SUMMARY_LENGTH_KEYS = {
  short: "generate.lengthShort",
  medium: "generate.lengthMedium",
  detailed: "generate.lengthDetailed",
} as const;

export default function GenerateScreen() {
  const theme = useAppTheme();
  const styles = useThemedStyles(createStyles, theme);
  const { isAuthenticated, user } = useAuth();
  const params = useLocalSearchParams<{ id: string; type?: string }>();
  const sourceId = params.id;
  const [type, setType] = useState<MaterialType>(
    isMaterialType(params.type) ? params.type : "summary",
  );
  const [source, setSource] = useState<Source | null>(null);
  const [loadingSource, setLoadingSource] = useState(true);
  const [options, setOptions] = useState<GenerateOptions>(() =>
    defaultGenerateOptions(user?.preferences),
  );
  const generation = useGenerateMaterial(sourceId);

  useEffect(() => {
    let cancelled = false;
    setLoadingSource(true);
    getSource(sourceId)
      .then((result) => {
        if (!cancelled) setSource(result);
      })
      // The source card is informational; generation still works without it.
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoadingSource(false);
      });
    return () => {
      cancelled = true;
    };
  }, [sourceId]);

  const setOption = useCallback(
    <K extends keyof GenerateOptions>(key: K, value: GenerateOptions[K]) => {
      setOptions((prev) => ({ ...prev, [key]: value }));
    },
    [],
  );

  const toggleQuestionType = useCallback((questionType: QuestionType) => {
    setOptions((prev) => {
      const selected = prev.questionTypes.includes(questionType);
      // A quiz needs at least one question type.
      if (selected && prev.questionTypes.length === 1) return prev;
      return {
        ...prev,
        questionTypes: selected
          ? prev.questionTypes.filter((t) => t !== questionType)
          : QUESTION_TYPES.filter((t) => t === questionType || prev.questionTypes.includes(t)),
      };
    });
  }, []);

  if (!isAuthenticated) return null;

  const close = () => goBackOr(`/source/${sourceId}`);

  const header = (
    <ScreenHeader title={i18n.t("generate.title")} onClose={close} closeVariant="close" bordered />
  );

  if (generation.phase !== "idle") {
    return (
      <SafeAreaView style={styles.screen} edges={["top", "bottom"]}>
        {header}
        <GenerationStatus
          type={type}
          phase={generation.phase}
          job={generation.job}
          error={generation.error}
          pollError={generation.pollError}
          onRetry={generation.retry}
          onRetryPoll={() => void generation.refetchJob()}
          onEditOptions={generation.reset}
          onLeave={close}
        />
      </SafeAreaView>
    );
  }

  if (loadingSource) {
    return (
      <SafeAreaView style={styles.screen} edges={["top", "bottom"]}>
        {header}
        <LoadingView />
      </SafeAreaView>
    );
  }

  const pageCount = source?.pageCount ?? null;
  const pageRange = validatePageRange(options.pageRange, pageCount);
  const pageRangeInvalid = pageRange.kind === "invalid";

  const submit = () => {
    if (pageRangeInvalid) return;
    void generation.start(type, buildMaterialOptions(type, options, pageCount));
  };

  return (
    <SafeAreaView style={styles.screen} edges={["top", "bottom"]}>
      {header}
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          {source ? <SourceSummaryCard source={source} /> : null}

          <OptionGroup title={i18n.t("generate.typeLabel")}>
            <SegmentedControl
              options={MATERIAL_TYPES.map((value) => ({
                value,
                label: i18n.t(`enums.materialTypes.${value}`),
                icon: materialTypeIconName(value),
              }))}
              value={type}
              onChange={setType}
            />
            <Text style={styles.typeDescription}>{i18n.t(`generate.typeDescription.${type}`)}</Text>
          </OptionGroup>

          {type === "summary" ? (
            <OptionGroup title={i18n.t("generate.summaryLength")}>
              <ChipGroup
                options={SUMMARY_LENGTHS.map((value) => ({
                  value,
                  label: i18n.t(SUMMARY_LENGTH_KEYS[value]),
                }))}
                selected={options.length}
                onToggle={(value) => setOption("length", value)}
              />
            </OptionGroup>
          ) : null}

          {type === "flashcards" ? (
            <OptionGroup title={i18n.t("generate.flashcardCountLabel")}>
              <CountStepper
                value={options.flashcardCount}
                {...COUNT_LIMITS.flashcards}
                unitLabel={(count) => i18n.t("generate.cardsUnit", { count })}
                onChange={(value) => setOption("flashcardCount", value)}
                testID="generate-flashcard-count"
              />
            </OptionGroup>
          ) : null}

          {type === "quiz" ? (
            <>
              <OptionGroup title={i18n.t("generate.quizCountLabel")}>
                <CountStepper
                  value={options.quizCount}
                  {...COUNT_LIMITS.quiz}
                  unitLabel={(count) => i18n.t("generate.questionsUnit", { count })}
                  onChange={(value) => setOption("quizCount", value)}
                  testID="generate-quiz-count"
                />
              </OptionGroup>
              <OptionGroup title={i18n.t("generate.difficulty")}>
                <ChipGroup
                  options={DIFFICULTIES.map((value) => ({
                    value,
                    label: i18n.t(`enums.difficulties.${value}`),
                  }))}
                  selected={options.difficulty}
                  onToggle={(value) => setOption("difficulty", value)}
                />
              </OptionGroup>
              <OptionGroup
                title={i18n.t("generate.questionTypes")}
                hint={i18n.t("generate.questionTypesHint")}
              >
                <ChipGroup
                  multiple
                  options={QUESTION_TYPES.map((value) => ({
                    value,
                    label: i18n.t(`enums.questionTypes.${value}`),
                  }))}
                  selected={options.questionTypes}
                  onToggle={toggleQuestionType}
                  testIDPrefix="generate-question-type"
                />
              </OptionGroup>
            </>
          ) : null}

          <OptionGroup title={i18n.t("generate.language")}>
            <ChipGroup
              options={LANGUAGES.map((value) => ({
                value,
                label: i18n.t(`enums.contentLanguages.${value}`),
              }))}
              selected={options.language}
              onToggle={(value) => setOption("language", value)}
            />
          </OptionGroup>

          <OptionGroup title={i18n.t("generate.level")}>
            <ChipGroup
              options={LEVELS.map((value) => ({
                value,
                label: i18n.t(`generate.levelShort.${value}`),
              }))}
              selected={options.level}
              onToggle={(value) => setOption("level", value)}
            />
          </OptionGroup>

          {pageCount && pageCount > 1 ? (
            <OptionGroup
              title={i18n.t("generate.pageRange")}
              hint={i18n.t("generate.pageRangeHint", { count: pageCount })}
            >
              <View style={styles.rangeRow}>
                <TextInput
                  style={[styles.rangeInput, pageRangeInvalid && styles.rangeInputInvalid]}
                  placeholder={i18n.t("generate.pageFrom")}
                  accessibilityLabel={i18n.t("generate.pageFrom")}
                  value={options.pageRange.from}
                  onChangeText={(from: string) =>
                    setOption("pageRange", { ...options.pageRange, from: from.replace(/\D/g, "") })
                  }
                  keyboardType="number-pad"
                  maxLength={4}
                  placeholderTextColor={theme.colors.onSurfaceVariant}
                  testID="generate-page-from"
                />
                <MaterialCommunityIcons
                  name="arrow-right"
                  size={18}
                  color={theme.colors.onSurfaceVariant}
                />
                <TextInput
                  style={[styles.rangeInput, pageRangeInvalid && styles.rangeInputInvalid]}
                  placeholder={i18n.t("generate.pageTo")}
                  accessibilityLabel={i18n.t("generate.pageTo")}
                  value={options.pageRange.to}
                  onChangeText={(to: string) =>
                    setOption("pageRange", { ...options.pageRange, to: to.replace(/\D/g, "") })
                  }
                  keyboardType="number-pad"
                  maxLength={4}
                  placeholderTextColor={theme.colors.onSurfaceVariant}
                  testID="generate-page-to"
                />
              </View>
              {pageRangeInvalid ? (
                <Text style={styles.fieldError} accessibilityRole="alert">
                  {i18n.t("generate.pageRangeInvalid", { count: pageCount })}
                </Text>
              ) : null}
            </OptionGroup>
          ) : null}
        </ScrollView>

        <View style={styles.footer}>
          <PrimaryButton
            label={i18n.t("generate.submit")}
            icon={
              <MaterialCommunityIcons
                name="creation-outline"
                size={20}
                color={theme.colors.onPrimary}
              />
            }
            onPress={submit}
            disabled={pageRangeInvalid}
            accessibilityLabel={i18n.t("generate.submit")}
            testID="generate-submit"
          />
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const createStyles = (theme: AppTheme) =>
  StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor: theme.colors.background,
    },
    flex: {
      flex: 1,
    },
    content: {
      paddingHorizontal: 20,
      paddingTop: 16,
      paddingBottom: 32,
    },
    typeDescription: {
      marginTop: 10,
      fontSize: 13,
      lineHeight: 19,
      color: theme.colors.onSurfaceVariant,
    },
    rangeRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
    },
    rangeInput: {
      flex: 1,
      minHeight: 48,
      paddingHorizontal: 14,
      borderRadius: tokens.radii.md,
      borderWidth: 1,
      borderColor: theme.colors.outlineVariant,
      backgroundColor: theme.colors.surface,
      color: theme.colors.onSurface,
      fontSize: 15,
      textAlign: "center",
    },
    rangeInputInvalid: {
      borderColor: theme.colors.error,
    },
    fieldError: {
      marginTop: 8,
      fontSize: 13,
      color: theme.colors.error,
    },
    footer: {
      paddingHorizontal: 20,
      paddingTop: 12,
      paddingBottom: 8,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: theme.colors.outlineVariant,
      backgroundColor: theme.colors.background,
    },
  });
