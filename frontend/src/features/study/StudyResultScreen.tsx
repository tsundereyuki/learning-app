import type { FlashcardItem, QuizQuestion } from "@/api/types";
import { useAuth } from "@/auth/AuthProvider";
import { Banner } from "@/components/ui/Banner";
import { PrimaryButton, SecondaryButton } from "@/components/ui/Buttons";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { Text } from "@/components/ui/Typography";
import { LoadingView } from "@/features/materials/components/LoadingView";
import { SectionHeading } from "@/features/materials/components/SectionHeading";
import { isFlashcardsContent, isQuizContent } from "@/features/materials/materialDisplay";
import { goBackOr } from "@/features/materials/navigation";
import i18n from "@/i18n";
import { formatDate } from "@/lib/format";
import { haptics } from "@/lib/haptics";
import { tokens } from "@/theme/tokens";
import { type AppTheme, useAppTheme } from "@/theme/useAppTheme";
import { useThemedStyles } from "@/theme/useThemedStyles";
import { router, useLocalSearchParams } from "expo-router";
import { useMemo, useState } from "react";
import { ScrollView, StyleSheet, TouchableOpacity, View } from "react-native";
import { AnswerReviewItem } from "./components/AnswerReviewItem";
import { ScoreBadge } from "./components/ScoreBadge";
import { StatTiles } from "./components/StatTiles";
import { StudyFrame } from "./components/StudyFrame";
import { ratingTiles, verdictTiles } from "./studyDisplay";
import { scoreToPercent, tallyRatings, tallyVerdicts } from "./studyScore";
import { useStudyResult } from "./useStudyResult";

export default function StudyResultScreen() {
  const theme = useAppTheme();
  const styles = useThemedStyles(createStyles, theme);
  const { isAuthenticated } = useAuth();
  const { sessionId } = useLocalSearchParams<{ sessionId: string }>();
  const result = useStudyResult(sessionId);
  const [missedOnly, setMissedOnly] = useState(false);
  const { session, answers, material } = result;

  const itemsById = useMemo(() => {
    const questions = new Map<string, QuizQuestion>();
    const cards = new Map<string, FlashcardItem>();
    if (material && isQuizContent(material.content)) {
      for (const q of material.content.questions) questions.set(q.id, q);
    }
    if (material && isFlashcardsContent(material.content)) {
      for (const c of material.content.cards) cards.set(c.id, c);
    }
    return { questions, cards };
  }, [material]);

  if (!isAuthenticated) return null;

  const close = () => goBackOr("/(tabs)/history");
  const title = i18n.t("study.resultTitle");

  if (result.loading) {
    return (
      <StudyFrame title={title} onClose={close}>
        <LoadingView />
      </StudyFrame>
    );
  }

  if (result.error || !session) {
    return (
      <StudyFrame title={title} onClose={close}>
        <View style={styles.centered}>
          <ErrorState error={result.error ?? "errors.NOT_FOUND"} onRetry={result.reload} />
        </View>
      </StudyFrame>
    );
  }

  const isQuiz = session.mode === "quiz";
  const percent = isQuiz ? scoreToPercent(session.score) : null;
  const tiles = isQuiz
    ? verdictTiles(theme, tallyVerdicts(answers.map((a) => a.verdict)))
    : ratingTiles(theme, tallyRatings(answers.map((a) => a.rating)));
  const isMissed = (a: (typeof answers)[number]) =>
    isQuiz ? a.verdict !== "correct" : a.rating === "again" || a.rating === "hard";
  const visibleAnswers = missedOnly ? answers.filter(isMissed) : answers;
  const language = i18n.language === "en" ? "en" : "th";
  const studyRoute = isQuiz
    ? (`/study/quiz/${session.materialId}` as const)
    : (`/study/flashcards/${session.materialId}` as const);

  return (
    <StudyFrame
      eyebrow={i18n.t(isQuiz ? "material.quizTitle" : "material.flashcardsTitle")}
      title={material?.title ?? title}
      onClose={close}
    >
      <ScrollView contentContainerStyle={styles.content}>
        {material?.generatedBy?.mode === "fixture" ? (
          <Banner message={i18n.t("material.fixtureWarning")} variant="fixture" />
        ) : null}

        <View style={styles.summary}>
          {percent !== null ? <ScoreBadge percent={percent} /> : null}
          <Text style={styles.summaryText}>
            {i18n.t(isQuiz ? "study.answeredOf" : "study.reviewedOf", {
              answered: session.itemsAnswered,
              total: session.itemsTotal,
            })}
          </Text>
          <Text style={styles.date}>
            {formatDate(session.completedAt ?? session.startedAt, language)}
          </Text>
        </View>

        {session.status !== "completed" ? (
          <Banner message={i18n.t("study.sessionUnfinished")} variant="info" />
        ) : null}

        <StatTiles tiles={tiles} />

        <SectionHeading
          title={i18n.t(isQuiz ? "study.answersTitle" : "study.ratingsTitle")}
          trailing={
            answers.length > 0 ? (
              <TouchableOpacity
                accessibilityRole="switch"
                accessibilityState={{ checked: missedOnly }}
                onPress={() => {
                  haptics.light();
                  setMissedOnly((v) => !v);
                }}
                style={styles.filter}
                testID="result-missed-toggle"
              >
                <Text style={styles.filterText}>
                  {missedOnly ? i18n.t("study.showAll") : i18n.t("study.missedOnly")}
                </Text>
              </TouchableOpacity>
            ) : null
          }
        />

        {visibleAnswers.length === 0 ? (
          <EmptyState title={missedOnly ? i18n.t("study.noMissed") : i18n.t("study.noAnswers")} />
        ) : (
          visibleAnswers.map((answer) => (
            <AnswerReviewItem
              key={answer.itemId}
              index={answers.indexOf(answer)}
              answer={answer}
              question={itemsById.questions.get(answer.itemId)}
              card={itemsById.cards.get(answer.itemId)}
            />
          ))
        )}
      </ScrollView>

      <View style={styles.footer}>
        {material ? (
          <SecondaryButton
            label={isQuiz ? i18n.t("study.retakeQuiz") : i18n.t("study.studyAgain")}
            onPress={() => router.replace(studyRoute)}
            style={styles.footerButton}
            testID="result-retake"
          />
        ) : null}
        <PrimaryButton
          label={i18n.t("common.done")}
          onPress={close}
          style={styles.footerButton}
          testID="result-done"
        />
      </View>
    </StudyFrame>
  );
}

const createStyles = (theme: AppTheme) =>
  StyleSheet.create({
    centered: {
      flex: 1,
      justifyContent: "center",
      padding: 20,
    },
    content: {
      paddingHorizontal: 20,
      paddingBottom: 32,
      gap: 16,
    },
    summary: {
      alignItems: "center",
      paddingVertical: 16,
      gap: 6,
    },
    summaryText: {
      fontSize: 15,
      fontWeight: "500",
      color: theme.colors.onSurface,
    },
    date: {
      fontSize: 13,
      color: theme.colors.onSurfaceVariant,
    },
    filter: {
      paddingHorizontal: 12,
      paddingVertical: 6,
      borderRadius: tokens.radii.full,
      backgroundColor: theme.colors.primaryContainer,
    },
    filterText: {
      fontSize: 13,
      fontWeight: "600",
      color: theme.colors.onPrimaryContainer,
    },
    footer: {
      flexDirection: "row",
      gap: 12,
      paddingHorizontal: 20,
      paddingTop: 12,
      paddingBottom: 8,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: theme.colors.outlineVariant,
      backgroundColor: theme.colors.background,
    },
    footerButton: {
      flex: 1,
      paddingHorizontal: 12,
    },
  });
