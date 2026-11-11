import { tokens } from "@/theme/tokens";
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
    langCard: {
      flex: 1,
      paddingVertical: 28,
      paddingHorizontal: 20,
      borderRadius: tokens.radii.xl,
      borderWidth: 2,
      alignItems: "center",
      justifyContent: "center",
    },
    langCardSelected: {
      borderColor: theme.colors.primary,
      backgroundColor: theme.colors.primaryContainer,
    },
    langCardUnselected: {
      borderColor: theme.colors.outlineVariant,
      backgroundColor: theme.colors.surface,
    },
    langLabel: {
      fontSize: 24,
      fontWeight: "700",
      marginTop: 8,
    },
    langSubLabel: {
      fontSize: 14,
      marginTop: 4,
    },
    buttonGroup: {
      flexDirection: "row",
      gap: 12,
      marginTop: 32,
    },
  });
