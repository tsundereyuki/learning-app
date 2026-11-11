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
    cardContainer: {
      flex: 1,
      paddingHorizontal: 20,
      paddingVertical: 16,
      justifyContent: "center",
    },
    ratingRow: {
      flexDirection: "row",
      gap: 8,
      paddingHorizontal: 20,
      paddingBottom: 30,
      justifyContent: "center",
    },
    ratingButton: {
      flex: 1,
      maxWidth: 80,
      paddingVertical: 12,
      borderRadius: tokens.radii.lg,
      alignItems: "center",
      justifyContent: "center",
      borderWidth: 2,
    },
    ratingButtonAgain: {
      backgroundColor: theme.colors.errorContainer,
      borderColor: theme.colors.error,
    },
    ratingButtonHard: {
      backgroundColor: theme.colors.warningContainer,
      borderColor: theme.colors.warning,
    },
    ratingButtonGood: {
      backgroundColor: theme.colors.infoContainer,
      borderColor: theme.colors.info,
    },
    ratingButtonEasy: {
      backgroundColor: theme.colors.successContainer,
      borderColor: theme.colors.success,
    },
    ratingText: {
      fontSize: 13,
      fontWeight: "700",
    },
    ratingTextAgain: { color: theme.colors.error },
    ratingTextHard: { color: theme.colors.warning },
    ratingTextGood: { color: theme.colors.info },
    ratingTextEasy: { color: theme.colors.success },
    dueInfo: {
      paddingHorizontal: 20,
      paddingBottom: 20,
      alignItems: "center",
    },
    dueText: {
      fontSize: 13,
      color: theme.colors.onSurfaceVariant,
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
      backgroundColor: theme.colors.primary,
    },
    modalButtonText: {
      fontSize: 15,
      fontWeight: "600",
    },
    modalButtonTextCancel: { color: theme.colors.onSurfaceVariant },
    modalButtonTextConfirm: { color: theme.colors.onPrimary },
  });
