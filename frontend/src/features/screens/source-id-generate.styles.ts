import { tokens } from "@/theme/tokens";
import type { AppTheme } from "@/theme/useAppTheme";
import { StyleSheet } from "react-native";

export const createStyles = (theme: AppTheme) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: "transparent",
    },
    handle: {
      width: 40,
      height: 5,
      borderRadius: 2.5,
      backgroundColor: theme.colors.outlineVariant,
      alignSelf: "center",
      marginTop: 8,
      marginBottom: 16,
    },
    header: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      paddingHorizontal: 20,
      paddingBottom: 16,
    },
    headerTitle: {
      fontSize: 20,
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
      paddingHorizontal: 20,
      paddingBottom: 30,
    },
    sourceInfo: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
      padding: 16,
      borderRadius: tokens.radii.xl,
      borderWidth: 1,
      marginBottom: 20,
    },
    sourceIcon: {
      width: 48,
      height: 48,
      borderRadius: tokens.radii.md,
      backgroundColor: theme.colors.primaryContainer,
      alignItems: "center",
      justifyContent: "center",
    },
    sourceTitle: {
      fontSize: 16,
      fontWeight: "600",
    },
    sourceMeta: {
      fontSize: 12,
      color: theme.colors.onSurfaceVariant,
    },
    section: {
      marginBottom: 24,
    },
    sectionTitle: {
      fontSize: 16,
      fontWeight: "700",
      marginBottom: 12,
    },
    optionRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      paddingVertical: 12,
      borderBottomWidth: 1,
      borderBottomColor: theme.colors.surfaceVariant,
    },
    optionLabel: {
      fontSize: 15,
      fontWeight: "500",
    },
    optionValue: {
      fontSize: 14,
      color: theme.colors.onSurfaceVariant,
    },
    sliderContainer: {
      paddingVertical: 8,
    },
    sliderLabel: {
      flexDirection: "row",
      justifyContent: "space-between",
      marginBottom: 8,
    },
    sliderValue: {
      fontSize: 14,
      fontWeight: "600",
      color: theme.colors.primary,
    },
    chipRow: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: 8,
    },
    chip: {
      paddingHorizontal: 14,
      paddingVertical: 8,
      borderRadius: tokens.radii.full,
      borderWidth: 1,
    },
    chipActive: {
      backgroundColor: theme.colors.primary,
      borderColor: theme.colors.primary,
    },
    chipInactive: {
      backgroundColor: theme.colors.surface,
      borderColor: theme.colors.outlineVariant,
    },
    chipText: {
      fontSize: 13,
      fontWeight: "600",
    },
    rangeRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
    },
    rangeInput: {
      flex: 1,
      borderWidth: 1,
      borderColor: theme.colors.outlineVariant,
      borderRadius: tokens.radii.md,
      paddingHorizontal: 12,
      paddingVertical: 10,
      fontSize: 15,
      textAlign: "center",
    },
    rangeSeparator: {
      fontSize: 14,
      color: theme.colors.onSurfaceVariant,
    },
    generateButton: {
      marginTop: 24,
      paddingVertical: 16,
      borderRadius: tokens.radii.lg,
    },
    generateButtonDisabled: {
      opacity: 0.6,
    },
    generatingOverlay: {
      ...StyleSheet.absoluteFill,
      backgroundColor: "rgba(255,255,255,0.95)",
      justifyContent: "center",
      alignItems: "center",
      paddingHorizontal: 40,
    },
    generatingTitle: {
      fontSize: 18,
      fontWeight: "700",
      marginTop: 20,
      marginBottom: 8,
      textAlign: "center",
    },
    generatingSubtitle: {
      fontSize: 14,
      color: theme.colors.onSurfaceVariant,
      textAlign: "center",
      marginBottom: 24,
    },
  });
