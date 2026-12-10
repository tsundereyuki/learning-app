import { Text } from "@/components/ui/Typography";
import { tokens } from "@/theme/tokens";
import { type AppTheme, useAppTheme } from "@/theme/useAppTheme";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import type { ReactNode } from "react";
import { type StyleProp, StyleSheet, View, type ViewStyle } from "react-native";
import type { IconName } from "../sourceDisplay";

export type NoticeTone = "info" | "warning" | "error";

interface NoticeProps {
  tone?: NoticeTone;
  title?: string;
  message: string;
  /** Optional content below the message, e.g. an action button. */
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
}

const ICONS: Record<NoticeTone, IconName> = {
  info: "information-outline",
  warning: "alert-outline",
  error: "alert-circle-outline",
};

function toneColors(tone: NoticeTone, { colors }: AppTheme) {
  switch (tone) {
    case "warning":
      return { bg: colors.warningContainer, fg: colors.onWarningContainer, icon: colors.warning };
    case "error":
      return { bg: colors.errorContainer, fg: colors.onErrorContainer, icon: colors.error };
    default:
      return { bg: colors.infoContainer, fg: colors.onInfoContainer, icon: colors.info };
  }
}

/** Inline, icon-led message block for warnings and errors inside a screen. */
export function Notice({ tone = "info", title, message, children, style }: NoticeProps) {
  const theme = useAppTheme();
  const colors = toneColors(tone, theme);
  return (
    <View
      accessible={!children}
      accessibilityRole={tone === "error" ? "alert" : undefined}
      style={[styles.container, { backgroundColor: colors.bg }, style]}
    >
      <MaterialCommunityIcons
        name={ICONS[tone]}
        size={tokens.iconSize.md}
        color={colors.icon}
        style={styles.icon}
      />
      <View style={styles.body}>
        {title ? <Text style={[styles.title, { color: colors.fg }]}>{title}</Text> : null}
        <Text style={[styles.message, { color: colors.fg }]}>{message}</Text>
        {children}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: tokens.spacing.md,
    padding: tokens.spacing.md,
    borderRadius: tokens.radii.md,
  },
  icon: {
    marginTop: 1,
  },
  body: {
    flex: 1,
    gap: tokens.spacing.xxs,
  },
  title: {
    ...tokens.typography.label,
  },
  message: {
    ...tokens.typography.bodySmall,
  },
});
