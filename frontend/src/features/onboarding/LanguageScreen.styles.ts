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
    body: {
      flex: 1,
      justifyContent: "center",
      width: "100%",
      maxWidth: 440,
      alignSelf: "center",
    },
    iconCircle: {
      width: 64,
      height: 64,
      borderRadius: tokens.radii.full,
      backgroundColor: theme.colors.primaryContainer,
      alignItems: "center",
      justifyContent: "center",
      alignSelf: "center",
      marginBottom: tokens.spacing["2xl"],
    },
    title: {
      textAlign: "center",
      color: theme.colors.onBackground,
    },
    subtitle: {
      marginTop: tokens.spacing.sm,
      textAlign: "center",
    },
    options: {
      marginTop: tokens.spacing["3xl"],
      marginBottom: tokens.spacing.lg,
      gap: tokens.spacing.md,
    },
    option: {
      flexDirection: "row",
      alignItems: "center",
      minHeight: 72,
      paddingHorizontal: tokens.spacing.lg,
      paddingVertical: tokens.spacing.md,
      borderRadius: tokens.radii.lg,
      borderWidth: 2,
      borderColor: theme.colors.outlineVariant,
      backgroundColor: theme.colors.surface,
    },
    optionSelected: {
      borderColor: theme.colors.primary,
      backgroundColor: theme.colors.primaryContainer,
    },
    optionText: {
      flex: 1,
      gap: tokens.spacing.xxs,
    },
    footer: {
      width: "100%",
      maxWidth: 440,
      alignSelf: "center",
      paddingBottom: tokens.spacing["2xl"],
    },
  });
