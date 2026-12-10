import type { Conversation } from "@/api/types";
import { Text } from "@/components/ui/Typography";
import i18n from "@/i18n";
import { tokens } from "@/theme/tokens";
import { type AppTheme, useAppTheme } from "@/theme/useAppTheme";
import { useThemedStyles } from "@/theme/useThemedStyles";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { memo } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { conversationTitle, formatConversationTime } from "../chatDisplay";

interface ConversationRowProps {
  conversation: Conversation;
  onPress: (conversation: Conversation) => void;
}

export const ConversationRow = memo(function ConversationRow({
  conversation,
  onPress,
}: ConversationRowProps) {
  const theme = useAppTheme();
  const styles = useThemedStyles(createStyles, theme);
  const title = conversationTitle(conversation);
  const time = formatConversationTime(conversation.updatedAt);
  const hasSource = !!conversation.sourceId;
  const preview = conversation.lastMessagePreview?.trim();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={[title, preview, time].filter(Boolean).join(", ")}
      onPress={() => onPress(conversation)}
      style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
    >
      <View style={[styles.avatar, hasSource ? styles.avatarSource : styles.avatarGeneral]}>
        <MaterialCommunityIcons
          name={hasSource ? "file-document-outline" : "message-text-outline"}
          size={20}
          color={hasSource ? theme.colors.onTertiaryContainer : theme.colors.onPrimaryContainer}
        />
      </View>
      <View style={styles.body}>
        <View style={styles.topLine}>
          <Text numberOfLines={1} style={styles.title}>
            {title}
          </Text>
          {time ? <Text style={styles.time}>{time}</Text> : null}
        </View>
        <Text numberOfLines={2} style={styles.preview}>
          {preview || (hasSource ? i18n.t("chat.newChatWithSource") : i18n.t("chat.noMessagesYet"))}
        </Text>
      </View>
    </Pressable>
  );
});

const createStyles = (theme: AppTheme) =>
  StyleSheet.create({
    row: {
      flexDirection: "row",
      alignItems: "flex-start",
      gap: 12,
      paddingHorizontal: 20,
      paddingVertical: 14,
    },
    rowPressed: {
      backgroundColor: theme.colors.surfaceVariant,
    },
    avatar: {
      width: 44,
      height: 44,
      borderRadius: tokens.radii.md,
      alignItems: "center",
      justifyContent: "center",
    },
    avatarGeneral: {
      backgroundColor: theme.colors.primaryContainer,
    },
    avatarSource: {
      backgroundColor: theme.colors.tertiaryContainer,
    },
    body: {
      flex: 1,
      minWidth: 0,
    },
    topLine: {
      flexDirection: "row",
      alignItems: "baseline",
      gap: 8,
      marginBottom: 2,
    },
    title: {
      flex: 1,
      fontSize: 15,
      lineHeight: 22,
      fontWeight: "600",
      color: theme.colors.onSurface,
    },
    time: {
      fontSize: 12,
      lineHeight: 16,
      color: theme.colors.onSurfaceVariant,
    },
    preview: {
      fontSize: 14,
      lineHeight: 20,
      color: theme.colors.onSurfaceVariant,
    },
  });
