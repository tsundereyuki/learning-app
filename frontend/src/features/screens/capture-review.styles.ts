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
    content: {
      flex: 1,
    },
    photoPager: {
      height: 400,
    },
    photoPage: {
      flex: 1,
      alignItems: "center",
      justifyContent: "center",
    },
    photoImage: {
      width: "100%",
      height: "100%",
      maxWidth: "100%",
      maxHeight: 380,
    },
    pageIndicator: {
      flexDirection: "row",
      justifyContent: "center",
      gap: 8,
      paddingVertical: 16,
    },
    pageDot: {
      width: 8,
      height: 8,
      borderRadius: 4,
      backgroundColor: theme.colors.outlineVariant,
    },
    pageDotActive: {
      backgroundColor: theme.colors.primary,
      width: 24,
    },
    bottomSection: {
      paddingHorizontal: 20,
      paddingBottom: 30,
      backgroundColor: theme.colors.surface,
      borderTopLeftRadius: tokens.radii["2xl"],
      borderTopRightRadius: tokens.radii["2xl"],
      marginTop: -tokens.radii["2xl"],
      shadowColor: theme.colors.shadow,
      shadowOffset: { width: 0, height: -4 },
      shadowOpacity: 0.1,
      shadowRadius: 12,
      elevation: 8,
    },
    actionRow: {
      flexDirection: "row",
      gap: 12,
      marginBottom: 20,
    },
    actionButton: {
      flex: 1,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 8,
      paddingVertical: 14,
      borderRadius: tokens.radii.lg,
    },
    actionButtonSecondary: {
      backgroundColor: theme.colors.surfaceVariant,
      borderWidth: 1,
      borderColor: theme.colors.outlineVariant,
    },
    actionButtonText: {
      fontSize: 15,
      fontWeight: "600",
    },
    formSection: {
      marginBottom: 20,
    },
    label: {
      fontSize: 14,
      fontWeight: "600",
      marginBottom: 8,
      color: theme.colors.onSurface,
    },
    textInput: {
      borderWidth: 1,
      borderColor: theme.colors.outlineVariant,
      borderRadius: tokens.radii.lg,
      paddingHorizontal: 16,
      paddingVertical: 14,
      fontSize: 15,
      backgroundColor: theme.colors.surface,
    },
    langChips: {
      flexDirection: "row",
      gap: 10,
    },
    langChip: {
      flex: 1,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 6,
      paddingVertical: 12,
      borderRadius: tokens.radii.lg,
      borderWidth: 1,
    },
    langChipActive: {
      backgroundColor: theme.colors.primary,
      borderColor: theme.colors.primary,
    },
    langChipInactive: {
      backgroundColor: theme.colors.surface,
      borderColor: theme.colors.outlineVariant,
    },
    langChipText: {
      fontSize: 14,
      fontWeight: "600",
    },
    uploadProgressContainer: {
      marginBottom: 16,
    },
    uploadProgressBar: {
      height: 6,
      borderRadius: 3,
      backgroundColor: theme.colors.outlineVariant,
      overflow: "hidden",
      marginBottom: 8,
    },
    uploadProgressFill: {
      height: "100%",
      backgroundColor: theme.colors.primary,
      borderRadius: 3,
    },
    uploadProgressText: {
      fontSize: 13,
      color: theme.colors.onSurfaceVariant,
      textAlign: "right",
    },
    uploadButton: {
      paddingVertical: 16,
      borderRadius: tokens.radii.lg,
    },
    uploadButtonDisabled: {
      opacity: 0.6,
    },
  });
