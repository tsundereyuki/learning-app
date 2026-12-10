import { tokens } from "@/theme/tokens";
import type { AppTheme } from "@/theme/useAppTheme";
import { StyleSheet } from "react-native";

const CONTENT_WIDTH = 480;

export const createStyles = (theme: AppTheme) =>
  StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor: theme.colors.background,
    },
    scrollContent: {
      flexGrow: 1,
      justifyContent: "center",
      paddingHorizontal: tokens.layout.screenPadding,
      paddingVertical: tokens.spacing["3xl"],
    },
    content: {
      width: "100%",
      maxWidth: CONTENT_WIDTH,
      alignSelf: "center",
    },
    iconCircle: {
      width: 64,
      height: 64,
      borderRadius: tokens.radii.full,
      backgroundColor: theme.colors.primaryContainer,
      alignItems: "center",
      justifyContent: "center",
      marginBottom: tokens.spacing["2xl"],
    },
    title: {
      color: theme.colors.onBackground,
    },
    description: {
      marginTop: tokens.spacing.md,
    },
    privacyLink: {
      flexDirection: "row",
      alignItems: "center",
      alignSelf: "flex-start",
      gap: tokens.spacing.xs,
      minHeight: tokens.layout.minTouchTarget,
      marginTop: tokens.spacing.sm,
    },
    checkboxRow: {
      flexDirection: "row",
      alignItems: "flex-start",
      gap: tokens.spacing.md,
      marginTop: tokens.spacing.lg,
      marginBottom: tokens.spacing.lg,
      padding: tokens.spacing.lg,
      borderRadius: tokens.radii.lg,
      borderWidth: 1,
      borderColor: theme.colors.outlineVariant,
      backgroundColor: theme.colors.surface,
    },
    checkboxRowChecked: {
      borderColor: theme.colors.primary,
    },
    checkboxLabel: {
      flex: 1,
    },
    versionError: {
      gap: tokens.spacing.xs,
      alignItems: "flex-start",
    },
    footer: {
      width: "100%",
      maxWidth: CONTENT_WIDTH,
      alignSelf: "center",
      gap: tokens.spacing.sm,
      paddingHorizontal: tokens.layout.screenPadding,
      paddingTop: tokens.spacing.md,
      paddingBottom: tokens.spacing.lg,
    },
    sheetOverlay: {
      flex: 1,
      justifyContent: "center",
      paddingHorizontal: tokens.layout.screenPadding,
      backgroundColor: theme.colors.scrim,
    },
    sheet: {
      width: "100%",
      maxWidth: CONTENT_WIDTH,
      maxHeight: "80%",
      alignSelf: "center",
      padding: tokens.spacing["2xl"],
      borderRadius: tokens.radii.xl,
      backgroundColor: theme.colors.surface,
    },
    sheetTitle: {
      marginBottom: tokens.spacing.md,
    },
    sheetBody: {
      marginBottom: tokens.spacing.xl,
    },
  });
