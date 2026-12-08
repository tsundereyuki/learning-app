import { tokens } from "@/theme/tokens";
import type { AppTheme } from "@/theme/useAppTheme";
import { StyleSheet } from "react-native";

export const createStyles = (theme: AppTheme) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: "transparent",
    },
    header: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      paddingHorizontal: 20,
      paddingTop: 16,
      paddingBottom: 12,
      backgroundColor: "transparent",
      borderBottomWidth: 1,
      borderBottomColor: theme.colors.outlineVariant,
    },
    headerTitle: {
      fontSize: 18,
      fontWeight: "700",
    },
    closeButton: {
      width: 40,
      height: 40,
      borderRadius: 20,
      backgroundColor: theme.colors.surfaceVariant,
      alignItems: "center",
      justifyContent: "center",
    },
    progressBar: {
      height: 4,
      backgroundColor: theme.colors.outlineVariant,
      borderRadius: 2,
      marginHorizontal: 20,
      marginTop: 8,
      overflow: "hidden",
    },
    progressFill: {
      height: "100%",
      borderRadius: 2,
    },
    progressText: {
      paddingHorizontal: 20,
      paddingTop: 4,
      paddingBottom: 12,
      fontSize: 13,
      textAlign: "center",
    },
    scrollContent: {
      flex: 1,
      paddingHorizontal: 20,
      paddingVertical: 16,
    },
    questionCard: {
      borderRadius: tokens.radii.xl,
      borderWidth: 1,
      padding: 20,
      marginBottom: 16,
    },
    questionNumber: {
      fontSize: 13,
      fontWeight: "600",
      marginBottom: 8,
    },
    questionPrompt: {
      fontSize: 18,
      fontWeight: "700",
      marginBottom: 16,
      lineHeight: 26,
    },
    choiceItem: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
      padding: 14,
      borderRadius: tokens.radii.lg,
      borderWidth: 2,
      marginBottom: 10,
    },
    choiceItemSelected: {},
    choiceItemCorrect: {
      borderColor: theme.colors.success,
      backgroundColor: theme.colors.successContainer,
    },
    choiceItemIncorrect: {
      borderColor: theme.colors.error,
      backgroundColor: theme.colors.errorContainer,
    },
    choiceLabelDefault: {},
    choiceLabelSelected: {},
    choiceLabelCorrect: {
      borderColor: theme.colors.success,
      color: theme.colors.success,
      backgroundColor: theme.colors.successContainer,
    },
    choiceLabelIncorrect: {
      borderColor: theme.colors.error,
      color: theme.colors.error,
      backgroundColor: theme.colors.errorContainer,
    },
    choiceTextCorrect: { color: theme.colors.onSuccessContainer },
    choiceTextIncorrect: { color: theme.colors.onErrorContainer },
    choiceTextDefault: {},
    shortAnswerInput: {
      borderWidth: 1,
      borderRadius: tokens.radii.lg,
      padding: 16,
      fontSize: 16,
      minHeight: 100,
      textAlignVertical: "top",
      marginBottom: 16,
    },
    submitButton: {
      marginTop: 8,
    },
    feedbackTitleCorrect: { color: theme.colors.onSuccessContainer },
    feedbackTitleIncorrect: { color: theme.colors.onErrorContainer },
    feedbackTitlePartial: { color: theme.colors.onWarningContainer },
    feedbackExplanationCorrect: { color: theme.colors.onSuccessContainer },
    feedbackExplanationIncorrect: { color: theme.colors.onErrorContainer },
    feedbackExplanationPartial: { color: theme.colors.onWarningContainer },
    nextButton: {
      marginTop: 16,
    },
    modalOverlay: {
      flex: 1,
      backgroundColor: "rgba(0,0,0,0.5)",
      justifyContent: "center",
      paddingHorizontal: 20,
    },
    modalContent: {
      backgroundColor: theme.colors.surface,
      borderRadius: tokens.radii.xl,
      padding: 24,
      alignItems: "center",
    },
    modalTitle: {
      fontSize: 20,
      fontWeight: "700",
      marginBottom: 8,
    },
    modalText: {
      fontSize: 15,
      lineHeight: 24,
      textAlign: "center",
      marginBottom: 20,
    },
    modalButtons: {
      flexDirection: "row",
      gap: 12,
      width: "100%",
    },
    modalButtonCancel: {
      backgroundColor: theme.colors.surfaceVariant,
      borderWidth: 1,
      borderColor: theme.colors.outlineVariant,
    },
    modalButtonConfirm: {
      backgroundColor: theme.colors.primary,
    },
    modalButtonTextCancel: { color: theme.colors.onSurfaceVariant },
    modalButtonTextConfirm: { color: theme.colors.onPrimary },
  });
