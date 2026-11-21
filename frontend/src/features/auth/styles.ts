import { tokens } from "@/theme/tokens";
import type { AppTheme } from "@/theme/useAppTheme";
import { StyleSheet } from "react-native";

export const createStyles = (theme: AppTheme) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: "transparent",
    },
    scrollContent: {
      flexGrow: 1,
      paddingHorizontal: 24,
      paddingVertical: 40,
      justifyContent: "center",
    },
    header: {
      alignItems: "center",
      marginBottom: 32,
    },
    brand: {
      fontSize: 36,
      lineHeight: 40,
      fontWeight: "700",
      marginBottom: 24,
    },
    title: {
      fontSize: 28,
      fontWeight: "800",
      marginBottom: 8,
    },
    subtitle: {
      fontSize: 16,
      lineHeight: 24,
      textAlign: "center",
    },
    form: {
      width: "100%",
      gap: 16,
    },
    inputLabel: {
      fontSize: 14,
      fontWeight: "600",
      marginBottom: 6,
    },
    textInput: {
      backgroundColor: theme.colors.surface,
      borderWidth: 1,
      borderColor: theme.colors.outlineVariant,
      borderRadius: tokens.radii.xl,
      paddingHorizontal: 16,
      paddingVertical: 14,
      fontSize: 16,
      color: theme.colors.onSurface,
    },
    textInputError: {
      borderColor: theme.colors.error,
    },
    errorText: {
      fontSize: 12,
      color: theme.colors.error,
      marginTop: 4,
      marginLeft: 4,
    },
    submitButton: {
      marginTop: 8,
    },
    divider: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
      marginVertical: 24,
    },
    dividerLine: {
      flex: 1,
      height: 1,
      backgroundColor: theme.colors.outlineVariant,
    },
    dividerText: {
      fontSize: 13,
      color: theme.colors.onSurfaceVariant,
      fontWeight: "500",
    },
    switchButton: {
      marginTop: 24,
      paddingVertical: 12,
    },
    footer: {
      marginTop: 32,
      paddingTop: 24,
      borderTopWidth: 1,
      borderTopColor: theme.colors.outlineVariant,
      alignItems: "center",
    },
    footerText: {
      fontSize: 13,
      color: theme.colors.onSurfaceVariant,
      textAlign: "center",
    },
    switchLink: {
      color: theme.colors.primary,
      fontWeight: "700",
    },
  });
