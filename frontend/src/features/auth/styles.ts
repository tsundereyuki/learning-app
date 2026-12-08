import type { AppTheme } from "@/theme/useAppTheme";
import { StyleSheet } from "react-native";

export const createStyles = (theme: AppTheme) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: "transparent",
    },
    scrollContent: {
      flexGrow: 1,
      paddingHorizontal: 24,
      paddingVertical: 40,
      justifyContent: "center",
    },
    header: {
      alignItems: "center",
      marginBottom: 32,
    },
    brand: {
      fontSize: 36,
      lineHeight: 40,
      fontWeight: "700",
      marginBottom: 24,
    },
    title: {
      fontSize: 28,
      fontWeight: "800",
      marginBottom: 8,
    },
    subtitle: {
      fontSize: 16,
      lineHeight: 24,
      textAlign: "center",
    },
    submitButton: {
      marginTop: 8,
    },
    switchButton: {
      marginTop: 24,
      paddingVertical: 12,
    },
  });
