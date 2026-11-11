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
    scoreCard: {
      marginHorizontal: 20,
      marginTop: 16,
      marginBottom: 24,
      borderRadius: tokens.radii["2xl"],
      padding: 24,
      alignItems: "center",
    },
    scoreCircle: {
      width: 120,
      height: 120,
      borderRadius: 60,
      alignItems: "center",
      justifyContent: "center",
      marginBottom: 16,
      shadowColor: theme.colors.shadow,
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.15,
      shadowRadius: 16,
      elevation: 4,
    },
    scoreNumber: {
      fontSize: 40,
      fontWeight: "800",
    },
    scoreLabel: {
      fontSize: 16,
      fontWeight: "600",
    },
    statsRow: {
      flexDirection: "row",
      justifyContent: "space-around",
      width: "100%",
      marginTop: 16,
      paddingTop: 16,
      borderTopWidth: 1,
    },
    statItem: {
      alignItems: "center",
    },
    statValue: {
      fontSize: 22,
      fontWeight: "800",
    },
    statLabel: {
      fontSize: 12,
      fontWeight: "500",
      marginTop: 2,
    },
    sectionTitle: {
      fontSize: 18,
      fontWeight: "700",
      paddingHorizontal: 20,
      marginBottom: 12,
    },
    itemCard: {
      marginHorizontal: 20,
      marginBottom: 12,
      borderRadius: tokens.radii.xl,
      borderWidth: 1,
      overflow: "hidden",
    },
    itemHeader: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
      padding: 16,
    },
    verdictBadge: {
      paddingHorizontal: 12,
      paddingVertical: 4,
      borderRadius: tokens.radii.full,
      fontSize: 11,
      fontWeight: "700",
    },
    verdictCorrect: {
      backgroundColor: theme.colors.successContainer,
      color: theme.colors.onSuccessContainer,
    },
    verdictPartial: {
      backgroundColor: theme.colors.warningContainer,
      color: theme.colors.onWarningContainer,
    },
    verdictIncorrect: {
      backgroundColor: theme.colors.errorContainer,
      color: theme.colors.onErrorContainer,
    },
    itemContent: {
      paddingHorizontal: 16,
      paddingBottom: 16,
    },
    questionPrompt: {
      fontSize: 15,
      fontWeight: "600",
      marginBottom: 12,
    },
    answerRow: {
      flexDirection: "row",
      gap: 8,
      marginBottom: 8,
      flexWrap: "wrap",
    },
    answerLabel: {
      fontSize: 13,
      fontWeight: "600",
      color: theme.colors.onSurfaceVariant,
    },
    answerText: {
      fontSize: 13,
      lineHeight: 20,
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
      fontSize: 12,
      fontWeight: "600",
      color: theme.colors.onSuccessContainer,
      marginBottom: 4,
    },
    explanationText: {
      fontSize: 13,
      lineHeight: 20,
      color: theme.colors.onSuccessContainer,
    },
    sourceRefs: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: 4,
      marginTop: 12,
    },
    actionRow: {
      flexDirection: "row",
      gap: 12,
      paddingHorizontal: 20,
      paddingBottom: 30,
    },
    actionButton: {
      flex: 1,
    },
  });
