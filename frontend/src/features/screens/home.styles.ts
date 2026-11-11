import { tokens } from "@/theme/tokens";
import type { AppTheme } from "@/theme/useAppTheme";
import { StyleSheet } from "react-native";

export const createStyles = (theme: AppTheme) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: "transparent",
    },
    scrollView: {
      flex: 1,
    },
    scrollContent: {
      paddingHorizontal: 16,
      paddingBottom: 104,
    },
    hero: {
      padding: 18,
      borderRadius: tokens.radii["3xl"],
      marginBottom: 20,
      overflow: "hidden",
    },
    header: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      marginBottom: 18,
    },
    greeting: {
      fontSize: 30,
      fontWeight: "700",
      lineHeight: 38,
    },
    greetingSub: {
      fontSize: 15,
      marginTop: 2,
    },
    actionRow: {
      flexDirection: "row",
      gap: 10,
      marginBottom: 0,
    },
    actionButton: {
      flex: 1,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 8,
      minHeight: 58,
      paddingVertical: 16,
      borderRadius: tokens.radii.full,
    },
    sectionHeader: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      marginBottom: 12,
      marginTop: 8,
    },
    sectionTitle: {
      fontSize: 18,
      fontWeight: "700",
    },
    seeAll: {
      fontSize: 14,
      fontWeight: "600",
    },
    statsRow: {
      flexDirection: "row",
      gap: 8,
      marginBottom: 24,
    },
    statCard: {
      flex: 1,
      padding: 14,
      minHeight: 104,
      borderRadius: tokens.radii["2xl"],
      borderWidth: 0,
      justifyContent: "space-between",
    },
    statValue: {
      fontSize: 32,
      fontWeight: "700",
      marginBottom: 2,
    },
    statLabel: {
      fontSize: 12,
      lineHeight: 17,
      fontWeight: "500",
    },
    jobCard: {
      marginBottom: 12,
      padding: 16,
      borderRadius: tokens.radii.xl,
      borderWidth: 1,
    },
    jobHeader: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      marginBottom: 8,
    },
    jobTitle: {
      fontSize: 15,
      fontWeight: "600",
    },
    jobStatus: {
      fontSize: 12,
      fontWeight: "600",
      paddingHorizontal: 8,
      paddingVertical: 3,
      borderRadius: tokens.radii.full,
    },
    sourceItem: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
      padding: 14,
      borderRadius: tokens.radii.xl,
      borderWidth: 1,
      marginBottom: 10,
    },
    sourceIcon: {
      width: 48,
      height: 48,
      borderRadius: tokens.radii.md,
      alignItems: "center",
      justifyContent: "center",
    },
    sourceInfo: {
      flex: 1,
    },
    sourceTitle: {
      fontSize: 15,
      fontWeight: "600",
      marginBottom: 2,
    },
    sourceMeta: {
      fontSize: 12,
      flexDirection: "row",
      gap: 12,
    },
    sourceStatus: {
      flexDirection: "row",
      alignItems: "center",
      gap: 4,
      paddingHorizontal: 8,
      paddingVertical: 3,
      borderRadius: tokens.radii.full,
    },
    materialItem: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
      padding: 14,
      borderRadius: tokens.radii.xl,
      borderWidth: 1,
      marginBottom: 10,
    },
    materialIcon: {
      width: 48,
      height: 48,
      borderRadius: tokens.radii.md,
      alignItems: "center",
      justifyContent: "center",
    },
    materialInfo: {
      flex: 1,
    },
    materialTitle: {
      fontSize: 15,
      fontWeight: "600",
      marginBottom: 2,
    },
    materialMeta: {
      fontSize: 12,
      flexDirection: "row",
      gap: 12,
    },
    emptyContainer: {
      paddingVertical: 40,
      alignItems: "center",
    },
    bannerContainer: {
      marginBottom: 16,
      paddingHorizontal: 20,
    },
    fixtureBanner: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
      padding: 12,
      borderRadius: tokens.radii.md,
      backgroundColor: theme.colors.warningContainer,
      borderWidth: 1,
      borderColor: theme.colors.warning,
    },
    fixtureText: {
      fontSize: 13,
      fontWeight: "500",
      color: theme.colors.onWarningContainer,
      flex: 1,
    },
  });
