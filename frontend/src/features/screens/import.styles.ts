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
      paddingHorizontal: 20,
      paddingTop: 24,
    },
    section: {
      marginBottom: 24,
      backgroundColor: theme.colors.surface,
      borderRadius: tokens.radii.xl,
      borderWidth: 1,
      borderColor: theme.colors.outlineVariant,
      overflow: "hidden",
    },
    sectionTitle: {
      fontSize: 18,
      fontWeight: "700",
      paddingHorizontal: 20,
      paddingTop: 20,
      paddingBottom: 8,
    },
    sectionDesc: {
      fontSize: 14,
      color: theme.colors.onSurfaceVariant,
      paddingHorizontal: 20,
      paddingBottom: 16,
      lineHeight: 22,
    },
    optionButton: {
      flexDirection: "row",
      alignItems: "center",
      gap: 16,
      paddingHorizontal: 20,
      paddingVertical: 16,
      borderTopWidth: 1,
      borderTopColor: theme.colors.surfaceVariant,
    },
    optionIcon: {
      width: 48,
      height: 48,
      borderRadius: tokens.radii.md,
      alignItems: "center",
      justifyContent: "center",
    },
    optionInfo: {
      flex: 1,
    },
    optionLabel: {
      fontSize: 15,
      fontWeight: "600",
      marginBottom: 2,
    },
    optionMeta: {
      fontSize: 13,
      color: theme.colors.onSurfaceVariant,
    },
    divider: {
      height: 1,
      backgroundColor: theme.colors.surfaceVariant,
      marginHorizontal: 20,
    },
    selectedFilesContainer: {
      marginTop: 24,
      paddingHorizontal: 20,
    },
    selectedFilesTitle: {
      fontSize: 16,
      fontWeight: "700",
      marginBottom: 12,
    },
    selectedFileItem: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
      padding: 12,
      borderRadius: tokens.radii.lg,
      backgroundColor: "transparent",
      borderWidth: 1,
      borderColor: theme.colors.outlineVariant,
      marginBottom: 8,
    },
    selectedFileIcon: {
      width: 40,
      height: 40,
      borderRadius: tokens.radii.md,
      backgroundColor: theme.colors.primaryContainer,
      alignItems: "center",
      justifyContent: "center",
    },
    selectedFileInfo: {
      flex: 1,
    },
    selectedFileName: {
      fontSize: 14,
      fontWeight: "500",
      marginBottom: 2,
    },
    selectedFileMeta: {
      fontSize: 12,
      color: theme.colors.onSurfaceVariant,
    },
    selectedFileDelete: {
      width: 32,
      height: 32,
      borderRadius: 16,
      backgroundColor: theme.colors.errorContainer,
      alignItems: "center",
      justifyContent: "center",
    },
    uploadButton: {
      marginHorizontal: 20,
      marginTop: 20,
      marginBottom: 30,
    },
    uploadButtonDisabled: {
      opacity: 0.6,
    },
    emptyState: {
      paddingVertical: 40,
      alignItems: "center",
    },
  });
