import { tokens } from "@/theme/tokens";
import type { AppTheme } from "@/theme/useAppTheme";
import { StyleSheet } from "react-native";

export const createStyles = (theme: AppTheme) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: theme.colors.background,
      paddingHorizontal: tokens.layout.screenPadding,
    },
    topBar: {
      minHeight: 48,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      paddingTop: tokens.spacing.sm,
    },
    body: {
      flex: 1,
      alignItems: "center",
      justifyContent: "center",
      width: "100%",
      maxWidth: 440,
      alignSelf: "center",
    },
    illustration: {
      width: 128,
      height: 128,
      borderRadius: tokens.radii["3xl"],
      backgroundColor: theme.colors.primaryContainer,
      alignItems: "center",
      justifyContent: "center",
      marginBottom: tokens.spacing["3xl"],
    },
    counter: {
      marginBottom: tokens.spacing.sm,
      textTransform: "uppercase",
    },
    title: {
      textAlign: "center",
      color: theme.colors.onBackground,
    },
    description: {
      marginTop: tokens.spacing.md,
      textAlign: "center",
    },
    footer: {
      width: "100%",
      maxWidth: 440,
      alignSelf: "center",
      paddingBottom: tokens.spacing["2xl"],
      gap: tokens.spacing["2xl"],
    },
    dots: {
      flexDirection: "row",
      justifyContent: "center",
      gap: tokens.spacing.sm,
    },
    dot: {
      width: 8,
      height: 8,
      borderRadius: tokens.radii.full,
      backgroundColor: theme.colors.outlineVariant,
    },
    dotActive: {
      width: 24,
      backgroundColor: theme.colors.primary,
    },
  });
