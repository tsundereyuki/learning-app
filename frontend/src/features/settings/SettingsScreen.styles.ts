import { tokens } from "@/theme/tokens";
import type { AppTheme } from "@/theme/useAppTheme";
import { StyleSheet } from "react-native";

export const createStyles = (theme: AppTheme) =>
  StyleSheet.create({
    container: {
      flex: 1,
    },
    scrollContent: {
      paddingHorizontal: 16,
    },
    header: {
      marginBottom: 20,
      paddingHorizontal: 4,
    },
    title: {
      fontSize: 32,
      lineHeight: 40,
      fontWeight: "700",
    },
    subtitle: {
      marginTop: 2,
      fontSize: 14,
      lineHeight: 20,
    },
    section: {
      padding: 16,
      marginBottom: 16,
      borderRadius: tokens.radii["2xl"],
      borderWidth: 1,
      overflow: "hidden",
    },
    sectionTitle: {
      marginBottom: 14,
      fontSize: 13,
      lineHeight: 18,
      fontWeight: "700",
      letterSpacing: 0.3,
    },
    profileRow: {
      flexDirection: "row",
      alignItems: "center",
    },
    avatar: {
      width: 52,
      height: 52,
      marginRight: 12,
      borderRadius: tokens.radii.full,
      alignItems: "center",
      justifyContent: "center",
    },
    avatarText: {
      fontSize: 19,
      fontWeight: "700",
    },
    profileText: {
      flex: 1,
      minWidth: 0,
    },
    userName: {
      fontSize: 17,
      lineHeight: 24,
      fontWeight: "700",
    },
    userMeta: {
      fontSize: 13,
      lineHeight: 18,
    },
    accountBadge: {
      maxWidth: 96,
      paddingHorizontal: 10,
      paddingVertical: 6,
      borderRadius: tokens.radii.full,
    },
    accountBadgeText: {
      fontSize: 11,
      fontWeight: "700",
      textAlign: "center",
    },
    accountActions: {
      marginTop: 16,
      gap: 10,
    },
    accountButton: {
      minHeight: 48,
      paddingHorizontal: 16,
      paddingVertical: 12,
      borderRadius: tokens.radii.full,
      alignItems: "center",
      justifyContent: "center",
    },
    accountButtonText: {
      fontSize: 14,
      lineHeight: 20,
      fontWeight: "700",
      textAlign: "center",
    },
    logoutButton: {
      marginTop: 16,
    },
    preferenceBlock: {
      paddingVertical: 12,
    },
    preferenceLabel: {
      marginBottom: 10,
      fontSize: 15,
      lineHeight: 22,
      fontWeight: "600",
    },
    choiceGrid: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: 8,
    },
    choiceChip: {
      minHeight: 40,
      maxWidth: "100%",
      paddingHorizontal: 12,
      paddingVertical: 8,
      borderWidth: 1,
      borderRadius: tokens.radii.full,
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
    },
    choiceIcon: {
      fontSize: 16,
    },
    choiceLabel: {
      flexShrink: 1,
      fontSize: 13,
      lineHeight: 18,
      fontWeight: "600",
    },
    selectedMark: {
      width: 17,
      height: 17,
      borderRadius: 9,
      alignItems: "center",
      justifyContent: "center",
    },
    selectedMarkText: {
      fontSize: 11,
      lineHeight: 14,
      fontWeight: "800",
    },
    statusRow: {
      flexDirection: "row",
      alignItems: "center",
    },
    statusDot: {
      width: 14,
      height: 14,
      marginRight: 12,
      borderRadius: 7,
    },
    statusText: {
      flex: 1,
    },
    rowTitle: {
      fontSize: 15,
      lineHeight: 21,
      fontWeight: "600",
    },
    rowDescription: {
      fontSize: 13,
      lineHeight: 19,
    },
    linkRow: {
      minHeight: 48,
      marginTop: 10,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
    },
    linkLabel: {
      flex: 1,
      fontSize: 14,
      lineHeight: 20,
      fontWeight: "700",
    },
    chevron: {
      fontSize: 28,
      lineHeight: 28,
    },
    dangerDescription: {
      fontSize: 13,
      lineHeight: 20,
    },
    deleteButton: {
      minHeight: 50,
      marginTop: 16,
      paddingHorizontal: 16,
      borderRadius: tokens.radii.full,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 8,
    },
    deleteButtonText: {
      fontSize: 14,
      lineHeight: 20,
      fontWeight: "700",
      textAlign: "center",
    },
    deleteIcon: {
      fontSize: 20,
      lineHeight: 22,
      fontWeight: "700",
    },
    aboutRow: {
      gap: 4,
    },
  });
