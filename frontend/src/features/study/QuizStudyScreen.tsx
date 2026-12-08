import { completeStudySession, submitQuizAnswer } from "@/api/endpoints/study";
import type { AnswerResult, QuizContent } from "@/api/types";
import { useAuth } from "@/auth/AuthProvider";
import { PrimaryButton } from "@/components/ui/Buttons";
import { ErrorState } from "@/components/ui/ErrorState";
import { QuizVerdict } from "@/components/ui/QuizVerdict";
import { Text, TextInput } from "@/components/ui/Typography";
import i18n from "@/i18n";
import { haptics } from "@/lib/haptics";
import { useAppTheme as useTheme } from "@/theme/useAppTheme";
import { useThemedStyles } from "@/theme/useThemedStyles";
import { router, useLocalSearchParams } from "expo-router";
import { useCallback, useRef, useState } from "react";
import { Modal, ScrollView, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { createStyles } from "./QuizStudyScreen.styles";
import { StudyCompleteView } from "./StudyCompleteView";
import { useStudySession } from "./useStudySession";

export default function QuizStudyScreen() {
  const theme = useTheme();
  const styles = useThemedStyles(createStyles, theme);
  const { isAuthenticated } = useAuth();
  const { materialId } = useLocalSearchParams<{ materialId: string }>();
  const { material, sessionId, loading, error, reload } = useStudySession(materialId, "quiz");
  const [currentIndex, setCurrentIndex] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const submittingRef = useRef(false);
  const [actionError, setActionError] = useState<unknown>(null);
  const [showExitConfirm, setShowExitConfirm] = useState(false);
  const [completed, setCompleted] = useState(false);
  const [selectedChoice, setSelectedChoice] = useState<string | null>(null);
  const [shortAnswer, setShortAnswer] = useState("");
  const [lastResult, setLastResult] = useState<AnswerResult | null>(null);
  const [showFeedback, setShowFeedback] = useState(false);

  const questions = (material?.content as QuizContent | undefined)?.questions ?? [];
  const currentQuestion = questions[currentIndex];
  const progress = questions.length > 0 ? (currentIndex + 1) / questions.length : 0;
  const canSubmit = currentQuestion
    ? currentQuestion.type === "short_answer"
      ? shortAnswer.trim().length > 0
      : selectedChoice !== null
    : false;

  const handleChoiceSelect = useCallback(
    (choiceId: string) => {
      if (submitting || showFeedback) return;
      setSelectedChoice(choiceId);
      haptics.light();
    },
    [submitting, showFeedback],
  );

  /** Runs one server action at a time; a failure is shown inline and can be retried. */
  const runAction = useCallback(async (action: () => Promise<void>) => {
    if (submittingRef.current) return;
    submittingRef.current = true;
    setSubmitting(true);
    setActionError(null);
    try {
      await action();
    } catch (cause) {
      setActionError(cause);
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  }, []);

  const handleSubmit = useCallback(() => {
    if (!sessionId || !currentQuestion || !canSubmit) return;
    return runAction(async () => {
      const result = await submitQuizAnswer(
        sessionId,
        currentQuestion.type === "short_answer"
          ? { itemId: currentQuestion.id, text: shortAnswer }
          : { itemId: currentQuestion.id, choiceId: selectedChoice ?? undefined },
      );
      setLastResult(result);
      setShowFeedback(true);
      haptics.medium();
    });
  }, [sessionId, currentQuestion, canSubmit, shortAnswer, selectedChoice, runAction]);

  const handleNext = useCallback(() => {
    if (!sessionId) return;
    const nextIndex = currentIndex + 1;
    if (nextIndex >= questions.length) {
      return runAction(async () => {
        await completeStudySession(sessionId);
        setCompleted(true);
      });
    }
    setActionError(null);
    setCurrentIndex(nextIndex);
    setSelectedChoice(null);
    setShortAnswer("");
    setLastResult(null);
    setShowFeedback(false);
  }, [currentIndex, questions.length, sessionId, runAction]);

  const handleExit = useCallback(() => {
    if (completed || currentIndex === 0) {
      router.back();
    } else {
      setShowExitConfirm(true);
    }
  }, [completed, currentIndex]);

  const confirmExit = useCallback(() => {
    setShowExitConfirm(false);
    router.back();
  }, []);

  if (!isAuthenticated) return null;

  const renderHeader = (title: string, closable = true) => (
    <View style={styles.header}>
      {closable ? (
        <TouchableOpacity
          style={styles.closeButton}
          onPress={handleExit}
          accessibilityLabel={i18n.t("common.close")}
        >
          <Text style={[{ color: theme.colors.onSurfaceVariant, fontSize: 20 }]}>✕</Text>
        </TouchableOpacity>
      ) : (
        <View style={{ width: 40 }} />
      )}
      <Text style={[{ color: theme.colors.onSurface }, styles.headerTitle]} numberOfLines={2}>
        {title}
      </Text>
      <View style={{ width: 40 }} />
    </View>
  );

  const screenStyle = [{ backgroundColor: theme.colors.background }, styles.container];

  if (loading) {
    return (
      <SafeAreaView style={screenStyle}>
        <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
          <Text style={[{ color: theme.colors.onSurfaceVariant }]}>{i18n.t("common.loading")}</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (error) {
    return (
      <SafeAreaView style={screenStyle}>
        {renderHeader(i18n.t("material.quizTitle"))}
        <ErrorState error={error} onRetry={reload} />
      </SafeAreaView>
    );
  }

  if (!material || !sessionId || !currentQuestion) {
    return (
      <SafeAreaView style={screenStyle}>
        {renderHeader(i18n.t("material.quizTitle"))}
        <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
          <Text style={[{ color: theme.colors.onSurfaceVariant }]}>{i18n.t("common.error")}</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (completed) {
    return (
      <SafeAreaView style={screenStyle}>
        {renderHeader(i18n.t("study.completedTitle"), false)}
        <StudyCompleteView
          summary={i18n.t("material.questionsCount", { count: questions.length })}
        />
      </SafeAreaView>
    );
  }

  const isMultipleChoice = currentQuestion.type !== "short_answer";

  const getChoiceStyle = (choiceId: string) => {
    if (!showFeedback) {
      return selectedChoice === choiceId
        ? [
            styles.choiceItemSelected,
            { borderColor: theme.colors.primary, backgroundColor: theme.colors.primaryContainer },
          ]
        : styles.choiceItem;
    }
    if (choiceId === currentQuestion.correctChoiceId) return styles.choiceItemCorrect;
    if (selectedChoice === choiceId && choiceId !== currentQuestion.correctChoiceId)
      return styles.choiceItemIncorrect;
    return styles.choiceItem;
  };

  const getChoiceLabelStyle = (choiceId: string) => {
    if (!showFeedback) {
      return selectedChoice === choiceId
        ? [
            styles.choiceLabelSelected,
            {
              borderColor: theme.colors.primary,
              color: theme.colors.primary,
              backgroundColor: theme.colors.primaryContainer,
            },
          ]
        : [
            styles.choiceLabelDefault,
            { borderColor: theme.colors.outline, color: theme.colors.onSurface },
          ];
    }
    if (choiceId === currentQuestion.correctChoiceId) return styles.choiceLabelCorrect;
    if (selectedChoice === choiceId && choiceId !== currentQuestion.correctChoiceId)
      return styles.choiceLabelIncorrect;
    return [
      styles.choiceLabelDefault,
      { borderColor: theme.colors.outline, color: theme.colors.onSurface },
    ];
  };

  const getChoiceTextStyle = (choiceId: string) => {
    if (!showFeedback) return [styles.choiceTextDefault, { color: theme.colors.onSurface }];
    if (choiceId === currentQuestion.correctChoiceId) return styles.choiceTextCorrect;
    if (selectedChoice === choiceId && choiceId !== currentQuestion.correctChoiceId)
      return styles.choiceTextIncorrect;
    return [styles.choiceTextDefault, { color: theme.colors.onSurface }];
  };

  return (
    <SafeAreaView style={screenStyle}>
      {renderHeader(material.title)}

      <View style={styles.progressBar}>
        <View
          style={[
            styles.progressFill,
            { backgroundColor: theme.colors.primary, width: `${progress * 100}%` },
          ]}
        />
      </View>
      <Text style={[styles.progressText, { color: theme.colors.onSurfaceVariant }]}>
        {i18n.t("study.questionProgress", { current: currentIndex + 1, total: questions.length })}
      </Text>

      <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
        <View
          style={[
            styles.questionCard,
            { backgroundColor: theme.colors.surface, borderColor: theme.colors.outlineVariant },
          ]}
        >
          <Text style={[{ color: theme.colors.onSurface }, styles.questionNumber]}>
            {i18n.t("study.questionProgress", {
              current: currentIndex + 1,
              total: questions.length,
            })}
          </Text>
          <Text style={[{ color: theme.colors.onSurface }, styles.questionPrompt]}>
            {currentQuestion.prompt}
          </Text>

          {isMultipleChoice &&
            currentQuestion.choices &&
            currentQuestion.choices.map((choice, choiceIndex) => (
              <TouchableOpacity
                key={choice.id}
                style={getChoiceStyle(choice.id) as any}
                onPress={() => handleChoiceSelect(choice.id)}
                activeOpacity={0.9}
                disabled={submitting || showFeedback}
              >
                <View style={getChoiceLabelStyle(choice.id) as any}>
                  <Text style={{ color: theme.colors.onSurface }}>
                    {String.fromCharCode(65 + choiceIndex)}
                  </Text>
                </View>
                <Text
                  style={[{ color: theme.colors.onSurface }, getChoiceTextStyle(choice.id) as any]}
                >
                  {choice.text}
                </Text>
                {showFeedback && choice.id === currentQuestion.correctChoiceId && (
                  <Text style={[{ color: theme.colors.success, fontSize: 20 }]}>✓</Text>
                )}
                {showFeedback &&
                  selectedChoice === choice.id &&
                  choice.id !== currentQuestion.correctChoiceId && (
                    <Text style={[{ color: theme.colors.error, fontSize: 20 }]}>✗</Text>
                  )}
              </TouchableOpacity>
            ))}

          {!isMultipleChoice && (
            <TextInput
              style={[
                styles.shortAnswerInput,
                {
                  backgroundColor: theme.colors.surface,
                  borderColor: theme.colors.outline,
                  color: theme.colors.onSurface,
                },
              ]}
              placeholder={i18n.t("study.typeAnswerPlaceholder")}
              value={shortAnswer}
              onChangeText={setShortAnswer}
              multiline
              placeholderTextColor={theme.colors.outlineVariant}
              editable={!(submitting || showFeedback)}
              autoFocus
              blurOnSubmit={false}
            />
          )}

          {showFeedback && lastResult?.verdict && (
            <QuizVerdict
              verdict={lastResult.verdict}
              explanation={lastResult.explanation}
              questionExplanation={currentQuestion.explanation}
            />
          )}

          {actionError ? <ErrorState error={actionError} /> : null}

          {showFeedback && (
            <PrimaryButton
              label={
                currentIndex + 1 < questions.length
                  ? i18n.t("study.nextQuestion")
                  : i18n.t("common.done")
              }
              onPress={handleNext}
              style={styles.nextButton}
              loading={submitting}
            />
          )}

          {!showFeedback && (
            <PrimaryButton
              label={i18n.t("study.submitAnswer")}
              onPress={handleSubmit}
              style={styles.submitButton}
              loading={submitting}
              disabled={!canSubmit}
            />
          )}
        </View>
      </ScrollView>

      {showExitConfirm && (
        <Modal
          visible={showExitConfirm}
          animationType="slide"
          transparent
          onRequestClose={() => setShowExitConfirm(false)}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <Text style={[styles.modalTitle, { color: theme.colors.onSurface }]}>
                {i18n.t("common.close")}
              </Text>
              <Text style={[styles.modalText, { color: theme.colors.onSurface }]}>
                {i18n.t("study.questionProgress", {
                  current: currentIndex + 1,
                  total: questions.length,
                })}{" "}
                {i18n.t("common.cancel")}?
              </Text>
              <View style={styles.modalButtons}>
                <TouchableOpacity
                  style={styles.modalButtonCancel}
                  onPress={() => setShowExitConfirm(false)}
                  activeOpacity={0.9}
                >
                  <Text style={[{ color: theme.colors.onSurface }, styles.modalButtonTextCancel]}>
                    {i18n.t("common.cancel")}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.modalButtonConfirm}
                  onPress={confirmExit}
                  activeOpacity={0.9}
                >
                  <Text style={[{ color: theme.colors.onSurface }, styles.modalButtonTextConfirm]}>
                    {i18n.t("common.close")}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>
      )}
    </SafeAreaView>
  );
}
