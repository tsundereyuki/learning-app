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
    scrollContent: {
      paddingHorizontal: 20,
      paddingTop: 16,
      paddingBottom: 120,
    },
    materialCard: {
      marginBottom: 16,
      borderRadius: tokens.radii.xl,
      borderWidth: 1,
      overflow: "hidden",
    },
    materialHeader: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
      padding: 16,
    },
    materialIcon: {
      width: 56,
      height: 56,
      borderRadius: tokens.radii.lg,
      alignItems: "center",
      justifyContent: "center",
    },
    materialInfo: {
      flex: 1,
    },
    materialTitle: {
      fontSize: 18,
      fontWeight: "700",
      marginBottom: 4,
    },
    materialMeta: {
      fontSize: 13,
      flexDirection: "row",
      gap: 16,
      flexWrap: "wrap",
    },
    saveButton: {
      width: 40,
      height: 40,
      borderRadius: 20,
      alignItems: "center",
      justifyContent: "center",
    },
    contentSection: {
      padding: 16,
      borderTopWidth: 1,
    },
    sectionTitle: {
      fontSize: 16,
      fontWeight: "700",
      marginBottom: 12,
    },
    keyPointItem: {
      flexDirection: "row",
      gap: 8,
      marginBottom: 12,
      paddingVertical: 8,
      paddingHorizontal: 12,
      borderRadius: tokens.radii.md,
      borderWidth: 1,
    },
    keyPointText: {
      flex: 1,
      fontSize: 15,
      lineHeight: 24,
    },
    sectionItem: {
      marginBottom: 20,
    },
    sectionHeading: {
      fontSize: 17,
      fontWeight: "700",
      marginBottom: 8,
    },
    sectionBody: {
      fontSize: 15,
      lineHeight: 24,
    },
    glossaryItem: {
      flexDirection: "row",
      gap: 8,
      marginBottom: 10,
      paddingVertical: 8,
      paddingHorizontal: 12,
      borderRadius: tokens.radii.md,
      borderWidth: 1,
    },
    glossaryTerm: {
      fontWeight: "700",
      fontSize: 15,
    },
    glossaryDefinition: {
      flex: 1,
      fontSize: 15,
      lineHeight: 24,
    },
    limitationItem: {
      flexDirection: "row",
      gap: 8,
      marginBottom: 8,
      paddingVertical: 8,
      paddingHorizontal: 12,
      borderRadius: tokens.radii.md,
      backgroundColor: theme.colors.errorContainer,
      borderWidth: 1,
      borderColor: theme.colors.error,
    },
    limitationText: {
      flex: 1,
      fontSize: 14,
      lineHeight: 22,
      color: theme.colors.onErrorContainer,
    },
    flashcardItem: {
      marginBottom: 12,
      padding: 16,
      borderRadius: tokens.radii.lg,
      borderWidth: 1,
    },
    flashcardFront: {
      fontSize: 16,
      fontWeight: "600",
      marginBottom: 8,
    },
    flashcardBack: {
      fontSize: 15,
      lineHeight: 24,
      marginTop: 8,
      paddingTop: 8,
      borderTopWidth: 1,
    },
    quizItem: {
      marginBottom: 16,
      padding: 16,
      borderRadius: tokens.radii.lg,
      borderWidth: 1,
    },
    quizQuestion: {
      fontSize: 16,
      fontWeight: "600",
      marginBottom: 12,
    },
    choiceItem: {
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
      padding: 12,
      borderRadius: tokens.radii.md,
      borderWidth: 1,
      marginBottom: 8,
    },
    choiceText: {
      flex: 1,
      fontSize: 15,
    },
    explanation: {
      marginTop: 12,
      padding: 12,
      borderRadius: tokens.radii.md,
      backgroundColor: theme.colors.successContainer,
      borderWidth: 1,
      borderColor: theme.colors.success,
    },
    explanationLabel: {
      fontSize: 13,
      fontWeight: "600",
      color: theme.colors.onSuccessContainer,
      marginBottom: 4,
    },
    explanationText: {
      fontSize: 14,
      lineHeight: 22,
      color: theme.colors.onSuccessContainer,
    },
    actionRow: {
      flexDirection: "row",
      gap: 10,
      marginTop: 16,
    },
    actionButton: {
      flex: 1,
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
    },
    modalTitle: {
      fontSize: 20,
      fontWeight: "700",
      marginBottom: 8,
    },
    modalText: {
      fontSize: 15,
      lineHeight: 24,
      marginBottom: 20,
    },
    modalButtons: {
      flexDirection: "row",
      gap: 12,
    },
    modalButton: {
      flex: 1,
      paddingVertical: 12,
      borderRadius: tokens.radii.md,
      alignItems: "center",
    },
    modalButtonCancel: {
      backgroundColor: theme.colors.surfaceVariant,
      borderWidth: 1,
      borderColor: theme.colors.outlineVariant,
    },
    modalButtonConfirm: {
      backgroundColor: theme.colors.error,
    },
    modalButtonText: {
      fontSize: 15,
      fontWeight: "600",
    },
    modalButtonTextCancel: {
      color: theme.colors.onSurfaceVariant,
    },
    modalButtonTextConfirm: {
      color: theme.colors.onPrimary,
    },
  });
