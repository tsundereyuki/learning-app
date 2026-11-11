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
      paddingTop: 44,
      paddingBottom: 12,
      backgroundColor: "transparent",
      borderBottomWidth: 1,
      borderBottomColor: theme.colors.outlineVariant,
    },
    headerTitle: {
      fontSize: 26,
      fontWeight: "700",
    },
    scrollContent: {
      paddingHorizontal: 20,
      paddingTop: 16,
      paddingBottom: 120,
    },
    sectionTitle: {
      fontSize: 18,
      fontWeight: "700",
      marginBottom: 12,
      marginTop: 8,
    },
    jobCard: {
      marginBottom: 12,
      borderRadius: tokens.radii.xl,
      borderWidth: 1,
      overflow: "hidden",
    },
    jobHeader: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
      padding: 14,
    },
    jobIcon: {
      width: 44,
      height: 44,
      borderRadius: tokens.radii.md,
      alignItems: "center",
      justifyContent: "center",
    },
    jobInfo: {
      flex: 1,
    },
    jobTitle: {
      fontSize: 15,
      fontWeight: "600",
      marginBottom: 2,
    },
    jobMeta: {
      fontSize: 12,
      flexDirection: "row",
      gap: 12,
      flexWrap: "wrap",
    },
    jobStatusBadge: {
      flexDirection: "row",
      alignItems: "center",
      gap: 4,
      paddingHorizontal: 8,
      paddingVertical: 3,
      borderRadius: tokens.radii.full,
      fontSize: 11,
      fontWeight: "600",
    },
    sessionCard: {
      marginBottom: 12,
      borderRadius: tokens.radii.xl,
      borderWidth: 1,
      overflow: "hidden",
    },
    sessionHeader: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
      padding: 14,
    },
    sessionIcon: {
      width: 44,
      height: 44,
      borderRadius: tokens.radii.md,
      alignItems: "center",
      justifyContent: "center",
    },
    sessionInfo: {
      flex: 1,
    },
    sessionTitle: {
      fontSize: 15,
      fontWeight: "600",
      marginBottom: 2,
    },
    sessionMeta: {
      fontSize: 12,
      flexDirection: "row",
      gap: 12,
      flexWrap: "wrap",
    },
    sessionScore: {
      fontSize: 16,
      fontWeight: "700",
      marginRight: 12,
    },
    actionButton: {
      paddingHorizontal: 14,
      paddingVertical: 8,
      borderRadius: tokens.radii.md,
      borderWidth: 1,
      backgroundColor: theme.colors.surface,
    },
    actionButtonText: {
      fontSize: 13,
      fontWeight: "600",
    },
    emptyState: {
      paddingVertical: 40,
      alignItems: "center",
    },
  });
