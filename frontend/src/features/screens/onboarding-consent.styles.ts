import { tokens } from "@/theme/tokens";
import type { AppTheme } from "@/theme/useAppTheme";
import { StyleSheet } from "react-native";

export const createStyles = (theme: AppTheme) =>
  StyleSheet.create({
    container: {
      flex: 1,
      paddingHorizontal: 24,
      paddingVertical: 20,
    },
    title: {
      fontSize: 24,
      fontWeight: "700",
      marginBottom: 8,
      lineHeight: 32,
    },
    content: {
      marginBottom: 24,
      lineHeight: 24,
    },
    consentText: {
      lineHeight: 22,
      marginBottom: 16,
    },
    privacyButton: {
      marginBottom: 24,
    },
    checkboxContainer: {
      flexDirection: "row",
      alignItems: "flex-start",
      marginBottom: 24,
      padding: 16,
      borderRadius: tokens.radii.md,
      borderWidth: 1,
    },
    checkbox: {
      width: 24,
      height: 24,
      borderRadius: 4,
      borderWidth: 2,
      marginRight: 12,
      marginTop: 2,
      alignItems: "center",
      justifyContent: "center",
    },
    checkboxChecked: {
      backgroundColor: theme.colors.primary,
      borderColor: theme.colors.primary,
    },
    checkboxUnchecked: {
      borderColor: theme.colors.outlineVariant,
      backgroundColor: "transparent",
    },
    checkboxLabel: {
      flex: 1,
      lineHeight: 22,
      fontSize: 15,
    },
    buttonGroup: {
      flexDirection: "row",
      gap: 12,
      marginTop: 8,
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
      maxHeight: "85%",
    },
    modalTitle: {
      fontSize: 20,
      fontWeight: "700",
      marginBottom: 16,
    },
    modalText: {
      lineHeight: 24,
      marginBottom: 16,
    },
    modalClose: {
      marginTop: 8,
      alignSelf: "flex-end",
    },
  });
