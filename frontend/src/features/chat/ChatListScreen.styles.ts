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
      paddingBottom: 8,
    },
    title: {
      fontSize: 26,
      fontWeight: "700",
    },
    listContent: {
      paddingHorizontal: 20,
      paddingBottom: 120,
    },
    conversationList: {
      flex: 1,
    },
    conversationItem: {
      padding: 16,
      borderRadius: tokens.radii.xl,
      borderWidth: 1,
      marginBottom: 12,
    },
    conversationHeader: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "flex-start",
      marginBottom: 8,
    },
    conversationTitle: {
      fontSize: 16,
      fontWeight: "600",
      flex: 1,
      marginRight: 12,
    },
    conversationMeta: {
      fontSize: 12,
      flexDirection: "row",
      gap: 12,
      marginTop: 8,
    },
    sourceBadge: {
      flexDirection: "row",
      alignItems: "center",
      gap: 4,
      paddingHorizontal: 8,
      paddingVertical: 3,
      borderRadius: tokens.radii.full,
      fontSize: 11,
      fontWeight: "600",
      backgroundColor: theme.colors.primaryContainer,
      color: theme.colors.primary,
    },
    newChatButton: {
      position: "absolute",
      right: 20,
      width: 56,
      height: 56,
      borderRadius: 28,
      backgroundColor: theme.colors.primary,
      alignItems: "center",
      justifyContent: "center",
      elevation: 6,
      shadowColor: theme.colors.shadow,
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.3,
      shadowRadius: 12,
    },
    modalOverlay: {
      flex: 1,
      backgroundColor: "rgba(0,0,0,0.5)",
      justifyContent: "center",
      paddingHorizontal: 20,
    },
    modalContent: {
      maxHeight: "80%",
      backgroundColor: theme.colors.surface,
      borderRadius: tokens.radii.xl,
      padding: 24,
    },
    modalTitle: {
      fontSize: 20,
      fontWeight: "700",
      marginBottom: 16,
    },
    sourceItem: {
      paddingVertical: 12,
      borderBottomWidth: 1,
      borderBottomColor: theme.colors.surfaceVariant,
    },
    sourceItemLast: {
      borderBottomWidth: 0,
    },
    sourceItemContent: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
    },
    sourceIcon: {
      width: 40,
      height: 40,
      borderRadius: tokens.radii.md,
      backgroundColor: theme.colors.primaryContainer,
      alignItems: "center",
      justifyContent: "center",
    },
    sourceInfo: {
      flex: 1,
    },
    sourceTitle: {
      fontSize: 15,
      fontWeight: "600",
    },
    sourceMeta: {
      fontSize: 12,
      color: theme.colors.onSurfaceVariant,
    },
    cancelButton: {
      marginTop: 20,
      alignItems: "center",
    },
    cancelText: {
      fontSize: 16,
      fontWeight: "600",
      color: theme.colors.onSurfaceVariant,
    },
  });
