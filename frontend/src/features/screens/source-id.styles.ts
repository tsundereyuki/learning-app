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
    sourceCard: {
      marginBottom: 16,
      borderRadius: tokens.radii.xl,
      borderWidth: 1,
      overflow: "hidden",
    },
    sourceHeader: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
      padding: 16,
    },
    sourceIcon: {
      width: 56,
      height: 56,
      borderRadius: tokens.radii.lg,
      alignItems: "center",
      justifyContent: "center",
    },
    sourceInfo: {
      flex: 1,
    },
    sourceTitle: {
      fontSize: 18,
      fontWeight: "700",
      marginBottom: 4,
    },
    sourceMeta: {
      fontSize: 13,
      flexDirection: "row",
      gap: 16,
      flexWrap: "wrap",
    },
    statusBadge: {
      flexDirection: "row",
      alignItems: "center",
      gap: 4,
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderRadius: tokens.radii.full,
      fontSize: 11,
      fontWeight: "600",
    },
    extractionCard: {
      marginBottom: 16,
      padding: 16,
      borderRadius: tokens.radii.xl,
      borderWidth: 1,
    },
    extractionTitle: {
      fontSize: 15,
      fontWeight: "600",
      marginBottom: 12,
    },
    extractionStatus: {
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
      marginBottom: 12,
    },
    extractionStatusText: {
      flex: 1,
    },
    qualityBadge: {
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderRadius: tokens.radii.full,
      fontSize: 11,
      fontWeight: "600",
    },
    warningItem: {
      flexDirection: "row",
      alignItems: "flex-start",
      gap: 8,
      paddingVertical: 8,
      paddingHorizontal: 12,
      borderRadius: tokens.radii.md,
      backgroundColor: theme.colors.warningContainer,
      borderWidth: 1,
      borderColor: theme.colors.warning,
      marginBottom: 8,
    },
    warningIcon: {
      fontSize: 16,
      marginTop: 1,
    },
    warningText: {
      flex: 1,
      fontSize: 13,
      lineHeight: 20,
      color: theme.colors.onWarningContainer,
    },
    previewSection: {
      marginBottom: 16,
    },
    previewTitle: {
      fontSize: 16,
      fontWeight: "700",
      marginBottom: 12,
    },
    imagePager: {
      height: 300,
      borderRadius: tokens.radii.xl,
      overflow: "hidden",
      marginBottom: 12,
    },
    imagePage: {
      flex: 1,
      alignItems: "center",
      justifyContent: "center",
    },
    previewImage: {
      width: "100%",
      height: "100%",
    },
    textPreview: {
      padding: 16,
      borderRadius: tokens.radii.xl,
      borderWidth: 1,
      maxHeight: 200,
    },
    textPreviewContent: {
      fontSize: 14,
      lineHeight: 22,
    },
    actionRow: {
      flexDirection: "row",
      gap: 10,
      marginBottom: 10,
    },
    actionButton: {
      flex: 1,
    },
    partialNotice: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
      padding: 12,
      borderRadius: tokens.radii.md,
      backgroundColor: theme.colors.warningContainer,
      borderWidth: 1,
      borderColor: theme.colors.warning,
      marginBottom: 12,
    },
    partialNoticeText: {
      flex: 1,
      fontSize: 13,
      color: theme.colors.onWarningContainer,
    },
    deleteConfirmText: {
      fontSize: 14,
      lineHeight: 22,
      marginBottom: 8,
    },
    keepMaterialsLabel: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
      marginTop: 12,
      paddingVertical: 8,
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
