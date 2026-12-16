import { Text } from "@/components/ui/Typography";
import i18n from "@/i18n";
import { tokens } from "@/theme/tokens";
import { type AppTheme, useAppTheme } from "@/theme/useAppTheme";
import { useThemedStyles } from "@/theme/useThemedStyles";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import type { IconName } from "../chatDisplay";

const STARTERS: Array<{ icon: IconName; key: string }> = [
  { icon: "text-box-search-outline", key: "chat.starterSummarize" },
  { icon: "lightbulb-on-outline", key: "chat.starterExplain" },
  { icon: "help-circle-outline", key: "chat.starterQuiz" },
];

interface ConversationEmptyStateProps {
  hasSource: boolean;
  onPickStarter: (prompt: string) => void;
}

/** First screen of a conversation: what the assistant can do, plus starter prompts. */
export function ConversationEmptyState({ hasSource, onPickStarter }: ConversationEmptyStateProps) {
  const theme = useAppTheme();
  const styles = useThemedStyles(createStyles, theme);

  return (
    <ScrollView
      contentContainerStyle={styles.container}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
    >
      <View style={styles.badge}>
        <MaterialCommunityIcons
          name="school-outline"
          size={28}
          color={theme.colors.onPrimaryContainer}
        />
      </View>
      <Text accessibilityRole="header" style={styles.title}>
        {i18n.t("chat.emptyConversation")}
      </Text>
      <Text style={styles.description}>
        {i18n.t(hasSource ? "chat.emptySourceHint" : "chat.emptyGeneralHint")}
      </Text>
      <View style={styles.starters}>
        {STARTERS.map((starter) => {
          const prompt = i18n.t(starter.key);
          return (
            <Pressable
              key={starter.key}
              accessibilityRole="button"
              onPress={() => onPickStarter(prompt)}
              style={({ pressed }) => [styles.starter, pressed && styles.starterPressed]}
            >
              <MaterialCommunityIcons name={starter.icon} size={20} color={theme.colors.primary} />
              <Text style={styles.starterText}>{prompt}</Text>
            </Pressable>
          );
        })}
      </View>
    </ScrollView>
  );
}

const createStyles = (theme: AppTheme) =>
  StyleSheet.create({
    container: {
      flexGrow: 1,
      justifyContent: "center",
      alignItems: "center",
      paddingHorizontal: 24,
      paddingVertical: 32,
    },
    badge: {
      width: 56,
      height: 56,
      borderRadius: 28,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: theme.colors.primaryContainer,
      marginBottom: 16,
    },
    title: {
      fontSize: 20,
      lineHeight: 28,
      fontWeight: "700",
      textAlign: "center",
      color: theme.colors.onSurface,
      marginBottom: 8,
    },
    description: {
      fontSize: 14,
      lineHeight: 22,
      textAlign: "center",
      color: theme.colors.onSurfaceVariant,
      maxWidth: 320,
      marginBottom: 24,
    },
    starters: {
      alignSelf: "stretch",
      gap: 8,
    },
    starter: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
      minHeight: 52,
      paddingHorizontal: 16,
      paddingVertical: 12,
      borderRadius: tokens.radii.lg,
      borderWidth: 1,
      borderColor: theme.colors.outlineVariant,
      backgroundColor: theme.colors.surface,
    },
    starterPressed: {
      backgroundColor: theme.colors.surfaceVariant,
    },
    starterText: {
      flex: 1,
      fontSize: 14,
      lineHeight: 20,
      color: theme.colors.onSurface,
    },
  });
