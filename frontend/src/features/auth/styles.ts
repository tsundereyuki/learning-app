import { tokens } from "@/theme/tokens";
import type { AppTheme } from "@/theme/useAppTheme";
import { StyleSheet } from "react-native";

export const createStyles = (theme: AppTheme) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: theme.colors.background,
    },
    topBar: {
      flexDirection: "row",
      justifyContent: "flex-end",
      paddingHorizontal: tokens.layout.screenPadding,
      paddingTop: tokens.spacing.sm,
    },
    scrollContent: {
      flexGrow: 1,
      justifyContent: "center",
      paddingHorizontal: tokens.layout.screenPadding,
      paddingVertical: tokens.spacing["3xl"],
    },
    content: {
      width: "100%",
      maxWidth: 440,
      alignSelf: "center",
    },
    header: {
      alignItems: "center",
      marginBottom: tokens.spacing["3xl"],
    },
    title: {
      marginTop: tokens.spacing["2xl"],
      textAlign: "center",
      color: theme.colors.onBackground,
    },
    subtitle: {
      marginTop: tokens.spacing.sm,
      textAlign: "center",
    },
    error: {
      marginBottom: tokens.spacing.lg,
    },
    methods: {
      marginTop: tokens.spacing.md,
      textAlign: "center",
    },
    switchButton: {
      marginTop: tokens.spacing["2xl"],
    },
    footer: {
      alignItems: "center",
      gap: tokens.spacing.md,
      paddingHorizontal: tokens.layout.screenPadding,
      paddingBottom: tokens.spacing.lg,
    },
    modeRow: {
      flexDirection: "row",
      flexWrap: "wrap",
      justifyContent: "center",
      alignItems: "center",
      gap: tokens.spacing.xs,
    },
    secureRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: tokens.spacing.xs,
    },
  });
