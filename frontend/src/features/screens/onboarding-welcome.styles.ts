import type { AppTheme } from "@/theme/useAppTheme";
import { StyleSheet } from "react-native";

export const createStyles = (theme: AppTheme) =>
  StyleSheet.create({
    container: {
      flex: 1,
      paddingHorizontal: 28,
      paddingVertical: 40,
      justifyContent: "center",
    },
    illustration: {
      width: 180,
      height: 180,
      alignSelf: "center",
      marginBottom: 32,
    },
    title: {
      fontSize: 28,
      fontWeight: "700",
      textAlign: "center",
      marginBottom: 10,
      lineHeight: 36,
    },
    subtitle: {
      fontSize: 16,
      textAlign: "center",
      marginBottom: 40,
      lineHeight: 24,
    },
    step: {
      flexDirection: "row",
      alignItems: "flex-start",
      marginBottom: 24,
      gap: 14,
    },
    stepNumber: {
      width: 36,
      height: 36,
      borderRadius: 18,
      backgroundColor: theme.colors.primaryContainer,
      alignItems: "center",
      justifyContent: "center",
      flexShrink: 0,
    },
    stepNumberText: {
      fontSize: 16,
      fontWeight: "700",
      color: theme.colors.primary,
    },
    stepText: {
      flex: 1,
    },
    stepTitle: {
      fontSize: 17,
      fontWeight: "700",
      lineHeight: 26,
    },
    stepDescription: {
      fontSize: 15,
      lineHeight: 22,
      marginTop: 2,
    },
    dots: {
      flexDirection: "row",
      justifyContent: "center",
      gap: 8,
      marginBottom: 24,
    },
    dot: {
      width: 8,
      height: 8,
      borderRadius: 4,
      backgroundColor: theme.colors.outlineVariant,
    },
    dotActive: {
      backgroundColor: theme.colors.primary,
      width: 22,
    },
    buttonGroup: {
      flexDirection: "row",
      gap: 12,
      marginTop: 24,
    },
    button: {
      flex: 1,
    },
  });
