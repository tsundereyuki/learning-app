import type { QuizContent, QuizQuestion } from "@/api/types";
import { Text } from "@/components/ui/Typography";
import i18n from "@/i18n";
import { haptics } from "@/lib/haptics";
import { tokens } from "@/theme/tokens";
import { type AppTheme, useAppTheme } from "@/theme/useAppTheme";
import { useThemedStyles } from "@/theme/useThemedStyles";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useState } from "react";
import { StyleSheet, TouchableOpacity, View } from "react-native";
import { SectionHeading } from "./SectionHeading";
import { SourceRefList } from "./SourceRefList";

interface QuizContentViewProps {
  content: QuizContent;
  sourceId: string | null;
}

export function choiceLetter(index: number): string {
  return String.fromCharCode(65 + index);
}

/**
 * Question list of a quiz. Answers stay hidden until the student asks for
 * them, so browsing the material does not spoil the quiz.
 */
export function QuizContentView({ content, sourceId }: QuizContentViewProps) {
  const theme = useAppTheme();
  const styles = useThemedStyles(createStyles, theme);
  const [showAnswers, setShowAnswers] = useState(false);
  const questions = content.questions ?? [];

  return (
    <View>
      <SectionHeading
        title={i18n.t("material.allQuestions")}
        trailing={
          <TouchableOpacity
            accessibilityRole="switch"
            accessibilityState={{ checked: showAnswers }}
            onPress={() => {
              haptics.light();
              setShowAnswers((value) => !value);
            }}
            style={styles.toggle}
            testID="quiz-toggle-answers"
          >
            <MaterialCommunityIcons
              name={showAnswers ? "eye-off-outline" : "eye-outline"}
              size={16}
              color={theme.colors.primary}
            />
            <Text style={styles.toggleText}>
              {showAnswers ? i18n.t("material.hideAnswers") : i18n.t("material.showAnswers")}
            </Text>
          </TouchableOpacity>
        }
      />
      {questions.map((question, index) => (
        <QuestionItem
          key={question.id}
          question={question}
          index={index}
          showAnswer={showAnswers}
          sourceId={sourceId}
          styles={styles}
        />
      ))}
    </View>
  );
}

function QuestionItem({
  question,
  index,
  showAnswer,
  sourceId,
  styles,
}: {
  question: QuizQuestion;
  index: number;
  showAnswer: boolean;
  sourceId: string | null;
  styles: ReturnType<typeof createStyles>;
}) {
  const theme = useAppTheme();
  const choices = question.choices ?? [];

  return (
    <View style={styles.card}>
      <View style={styles.metaRow}>
        <Text style={styles.number}>
          {i18n.t("material.questionNumber", { number: index + 1 })}
        </Text>
        <Text style={styles.typeLabel}>{i18n.t(`enums.questionTypes.${question.type}`)}</Text>
      </View>
      <Text style={styles.prompt}>{question.prompt}</Text>

      {choices.map((choice, choiceIndex) => {
        const correct = showAnswer && choice.id === question.correctChoiceId;
        return (
          <View
            key={choice.id}
            style={[styles.choice, correct && styles.choiceCorrect]}
            accessibilityLabel={
              correct ? `${choice.text}, ${i18n.t("material.correctAnswer")}` : choice.text
            }
          >
            <View style={[styles.letter, correct && styles.letterCorrect]}>
              <Text style={[styles.letterText, correct && styles.letterTextCorrect]}>
                {choiceLetter(choiceIndex)}
              </Text>
            </View>
            <Text style={[styles.choiceText, correct && styles.onCorrect]}>{choice.text}</Text>
            {correct ? (
              <MaterialCommunityIcons
                name="check-circle"
                size={18}
                color={theme.colors.onSuccessContainer}
              />
            ) : null}
          </View>
        );
      })}

      {showAnswer && question.type === "short_answer" && question.modelAnswer ? (
        <View style={styles.answerBlock}>
          <Text style={styles.answerLabel}>{i18n.t("study.modelAnswer")}</Text>
          <Text style={styles.answerText}>{question.modelAnswer}</Text>
        </View>
      ) : null}

      {showAnswer && question.explanation ? (
        <View style={styles.answerBlock}>
          <Text style={styles.answerLabel}>{i18n.t("study.explanation")}</Text>
          <Text style={styles.answerText}>{question.explanation}</Text>
          <SourceRefList refs={question.sourceRefs} sourceId={sourceId} />
        </View>
      ) : null}
    </View>
  );
}

const createStyles = (theme: AppTheme) =>
  StyleSheet.create({
    toggle: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      paddingVertical: 6,
      paddingHorizontal: 10,
      borderRadius: tokens.radii.full,
      backgroundColor: theme.colors.primaryContainer,
    },
    toggleText: {
      fontSize: 13,
      fontWeight: "600",
      color: theme.colors.onPrimaryContainer,
    },
    card: {
      borderRadius: tokens.radii.lg,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: theme.colors.outlineVariant,
      backgroundColor: theme.colors.surface,
      padding: 16,
      marginBottom: 12,
    },
    metaRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      marginBottom: 8,
      gap: 8,
    },
    number: {
      fontSize: 12,
      fontWeight: "700",
      color: theme.colors.primary,
    },
    typeLabel: {
      fontSize: 12,
      color: theme.colors.onSurfaceVariant,
    },
    prompt: {
      fontSize: 16,
      lineHeight: 24,
      fontWeight: "600",
      color: theme.colors.onSurface,
      marginBottom: 12,
    },
    choice: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
      paddingVertical: 10,
      paddingHorizontal: 12,
      borderRadius: tokens.radii.md,
      borderWidth: 1,
      borderColor: theme.colors.outlineVariant,
      marginBottom: 8,
    },
    choiceCorrect: {
      backgroundColor: theme.colors.successContainer,
      borderColor: theme.colors.success,
    },
    letter: {
      width: 26,
      height: 26,
      borderRadius: 13,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: theme.colors.surfaceVariant,
    },
    letterCorrect: {
      backgroundColor: theme.colors.success,
    },
    letterText: {
      fontSize: 13,
      fontWeight: "700",
      color: theme.colors.onSurfaceVariant,
    },
    letterTextCorrect: {
      color: theme.colors.onSuccess,
    },
    choiceText: {
      flex: 1,
      fontSize: 15,
      lineHeight: 22,
      color: theme.colors.onSurface,
    },
    onCorrect: {
      color: theme.colors.onSuccessContainer,
    },
    answerBlock: {
      marginTop: 8,
      padding: 12,
      borderRadius: tokens.radii.md,
      backgroundColor: theme.colors.surfaceVariant,
    },
    answerLabel: {
      fontSize: 12,
      fontWeight: "700",
      color: theme.colors.onSurfaceVariant,
      marginBottom: 4,
    },
    answerText: {
      fontSize: 14,
      lineHeight: 22,
      color: theme.colors.onSurface,
    },
  });
