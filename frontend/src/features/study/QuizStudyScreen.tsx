import type { Material, QuizContent } from "@/api/types";
import { useAuth } from "@/auth/AuthProvider";
import { PrimaryButton } from "@/components/ui/Buttons";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { QuizVerdict } from "@/components/ui/QuizVerdict";
import { Text, TextInput } from "@/components/ui/Typography";
import { LoadingView } from "@/features/materials/components/LoadingView";
import { choiceLetter } from "@/features/materials/components/QuizContentView";
import { goBackOr } from "@/features/materials/navigation";
import i18n from "@/i18n";
import { tokens } from "@/theme/tokens";
import { type AppTheme, useAppTheme } from "@/theme/useAppTheme";
import { useThemedStyles } from "@/theme/useThemedStyles";
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from "react-native";
import { StudyCompleteView } from "./StudyCompleteView";
import { ChoiceOption, type ChoiceState } from "./components/ChoiceOption";
import { StudyFrame } from "./components/StudyFrame";
import { StudyProgressBar } from "./components/StudyProgressBar";
import { verdictTiles } from "./studyDisplay";
import { tallyVerdicts } from "./studyScore";
import { useQuizSession } from "./useQuizSession";
import { useStudySession } from "./useStudySession";

export default function QuizStudyScreen() {
  const { isAuthenticated } = useAuth();
  const { materialId } = useLocalSearchParams<{ materialId: string }>();
  const session = useStudySession(materialId, "quiz");

  if (!isAuthenticated) return null;

  const leave = () => goBackOr(materialId ? `/material/${materialId}` : "/");
  const eyebrow = i18n.t("material.quizTitle");

  if (session.loading) {
    return (
      <StudyFrame eyebrow={eyebrow} onClose={leave}>
        <LoadingView />
      </StudyFrame>
    );
  }

  if (session.error || !session.material || !session.sessionId) {
    return (
      <StudyFrame eyebrow={eyebrow} onClose={leave}>
        <View style={layout.centered}>
          <ErrorState error={session.error ?? "errors.GENERIC_FALLBACK"} onRetry={session.reload} />
        </View>
      </StudyFrame>
    );
  }

  const questions = (session.material.content as QuizContent | undefined)?.questions ?? [];
  if (questions.length === 0) {
    return (
      <StudyFrame eyebrow={eyebrow} title={session.material.title} onClose={leave}>
        <EmptyState
          title={i18n.t("study.emptyQuiz")}
          actionLabel={i18n.t("study.backToMaterial")}
          onAction={leave}
        />
      </StudyFrame>
    );
  }

  return (
    <QuizSession
      key={session.sessionId}
      material={session.material}
      sessionId={session.sessionId}
      onLeave={leave}
      onRestart={session.reload}
    />
  );
}

function QuizSession({
  material,
  sessionId,
  onLeave,
  onRestart,
}: {
  material: Material;
  sessionId: string;
  onLeave: () => void;
  onRestart: () => void;
}) {
  const theme = useAppTheme();
  const styles = useThemedStyles(createStyles, theme);
  const questions = (material.content as QuizContent).questions;
  const quiz = useQuizSession(sessionId, questions);
  const [confirmExit, setConfirmExit] = useState(false);
  const eyebrow = i18n.t("material.quizTitle");

  const handleClose = () => {
    if (quiz.phase === "done" || quiz.answeredCount === 0) onLeave();
    else setConfirmExit(true);
  };

  if (quiz.phase === "done") {
    return (
      <StudyFrame eyebrow={eyebrow} title={material.title} onClose={onLeave}>
        <StudyCompleteView
          title={i18n.t("study.quizDoneTitle")}
          summary={i18n.t("study.quizDoneSummary", { count: quiz.answeredCount })}
          percent={quiz.percent}
          tiles={verdictTiles(theme, tallyVerdicts(Object.values(quiz.verdicts)))}
          primaryAction={{
            label: i18n.t("study.reviewAnswers"),
            onPress: () => router.replace(`/study/result/${sessionId}`),
            testID: "study-review",
          }}
          secondaryActions={[
            { label: i18n.t("study.retakeQuiz"), onPress: onRestart, testID: "study-again" },
            { label: i18n.t("common.done"), onPress: onLeave, testID: "study-done" },
          ]}
        />
      </StudyFrame>
    );
  }

  if (quiz.phase === "finishing" || quiz.phase === "finishFailed") {
    return (
      <StudyFrame eyebrow={eyebrow} title={material.title} onClose={onLeave}>
        <View style={layout.centered}>
          {quiz.phase === "finishing" ? (
            <LoadingView label={i18n.t("study.finishing")} />
          ) : (
            <ErrorState error={quiz.error} onRetry={quiz.retryFinish} />
          )}
        </View>
      </StudyFrame>
    );
  }

  const question = quiz.question;
  if (!question) return null;
  const correctChoiceId = quiz.result?.correctChoiceId ?? question.correctChoiceId;

  const choiceState = (choiceId: string): ChoiceState => {
    if (!quiz.answered) return quiz.selectedChoice === choiceId ? "selected" : "idle";
    if (choiceId === correctChoiceId) return "correct";
    if (choiceId === quiz.selectedChoice) return "incorrect";
    return "dimmed";
  };

  const progressLabel = i18n.t("study.questionProgress", {
    current: quiz.index + 1,
    total: quiz.total,
  });
  const isLast = quiz.index + 1 >= quiz.total;

  return (
    <StudyFrame eyebrow={eyebrow} title={material.title} onClose={handleClose}>
      <StudyProgressBar
        completed={quiz.index + (quiz.answered ? 1 : 0)}
        total={quiz.total}
        label={progressLabel}
      />
      <KeyboardAvoidingView
        style={layout.flex}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <Text style={styles.typeLabel}>{i18n.t(`enums.questionTypes.${question.type}`)}</Text>
          <Text accessibilityRole="header" style={styles.prompt} testID="quiz-prompt">
            {question.prompt}
          </Text>

          {quiz.isShortAnswer ? (
            <TextInput
              style={[styles.input, quiz.answered && styles.inputLocked]}
              placeholder={i18n.t("study.typeAnswerPlaceholder")}
              accessibilityLabel={i18n.t("study.yourAnswer")}
              value={quiz.shortAnswer}
              onChangeText={quiz.setShortAnswer}
              multiline
              textAlignVertical="top"
              placeholderTextColor={theme.colors.onSurfaceVariant}
              editable={!quiz.answered && !quiz.submitting}
              testID="quiz-short-answer"
            />
          ) : (
            <View accessibilityRole="radiogroup">
              {(question.choices ?? []).map((choice, choiceIndex) => (
                <ChoiceOption
                  key={choice.id}
                  letter={choiceLetter(choiceIndex)}
                  text={choice.text}
                  state={choiceState(choice.id)}
                  disabled={quiz.answered || quiz.submitting}
                  onPress={() => quiz.selectChoice(choice.id)}
                  testID={`quiz-choice-${choice.id}`}
                />
              ))}
            </View>
          )}

          {quiz.answered && quiz.result?.verdict ? (
            <QuizVerdict
              verdict={quiz.result.verdict}
              explanation={quiz.result.feedback}
              questionExplanation={quiz.result.explanation ?? question.explanation}
            />
          ) : null}

          {quiz.answered && quiz.isShortAnswer && question.modelAnswer ? (
            <View style={styles.modelAnswer}>
              <Text style={styles.modelAnswerLabel}>{i18n.t("study.modelAnswer")}</Text>
              <Text style={styles.modelAnswerText}>{question.modelAnswer}</Text>
            </View>
          ) : null}

          {quiz.error ? <ErrorState error={quiz.error} style={styles.inlineError} /> : null}
        </ScrollView>

        <View style={styles.footer}>
          {quiz.answered ? (
            <PrimaryButton
              label={isLast ? i18n.t("study.finishQuiz") : i18n.t("study.nextQuestion")}
              onPress={quiz.next}
              testID="quiz-next"
            />
          ) : (
            <PrimaryButton
              label={
                quiz.submitting ? i18n.t("study.feedbackLoading") : i18n.t("study.submitAnswer")
              }
              onPress={quiz.submit}
              loading={quiz.submitting}
              disabled={!quiz.canSubmit}
              testID="quiz-submit"
            />
          )}
        </View>
      </KeyboardAvoidingView>

      <ConfirmDialog
        visible={confirmExit}
        title={i18n.t("study.exitTitle")}
        message={i18n.t("study.exitMessage")}
        confirmLabel={i18n.t("study.exitConfirm")}
        cancelLabel={i18n.t("study.keepStudying")}
        onConfirm={() => {
          setConfirmExit(false);
          onLeave();
        }}
        onCancel={() => setConfirmExit(false)}
      />
    </StudyFrame>
  );
}

const layout = StyleSheet.create({
  flex: { flex: 1 },
  centered: {
    flex: 1,
    justifyContent: "center",
    padding: 20,
  },
});

const createStyles = (theme: AppTheme) =>
  StyleSheet.create({
    content: {
      paddingHorizontal: 20,
      paddingTop: 8,
      paddingBottom: 24,
    },
    typeLabel: {
      fontSize: 12,
      fontWeight: "600",
      color: theme.colors.primary,
      marginBottom: 8,
    },
    prompt: {
      fontSize: 19,
      lineHeight: 28,
      fontWeight: "600",
      color: theme.colors.onSurface,
      marginBottom: 20,
    },
    input: {
      minHeight: 120,
      padding: 14,
      borderRadius: tokens.radii.lg,
      borderWidth: 1.5,
      borderColor: theme.colors.outline,
      backgroundColor: theme.colors.surface,
      color: theme.colors.onSurface,
      fontSize: 16,
      lineHeight: 23,
    },
    inputLocked: {
      borderColor: theme.colors.outlineVariant,
      color: theme.colors.onSurfaceVariant,
    },
    modelAnswer: {
      marginTop: 12,
      padding: 14,
      borderRadius: tokens.radii.lg,
      backgroundColor: theme.colors.surfaceVariant,
    },
    modelAnswerLabel: {
      fontSize: 12,
      fontWeight: "700",
      color: theme.colors.onSurfaceVariant,
      marginBottom: 4,
    },
    modelAnswerText: {
      fontSize: 15,
      lineHeight: 22,
      color: theme.colors.onSurface,
    },
    inlineError: {
      marginTop: 16,
      padding: 12,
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
