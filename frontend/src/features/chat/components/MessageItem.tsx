import type { Message, SourceRef } from "@/api/types";
import { MarkdownLiteText } from "@/components/ui/MarkdownLiteText";
import { Text } from "@/components/ui/Typography";
import i18n from "@/i18n";
import { tokens } from "@/theme/tokens";
import { type AppTheme, useAppTheme } from "@/theme/useAppTheme";
import { useThemedStyles } from "@/theme/useThemedStyles";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { memo } from "react";
import { ActivityIndicator, Pressable, StyleSheet, View } from "react-native";
import { groundingMeta } from "../chatDisplay";
import type { OutgoingStatus } from "../hooks/useChatConversation";
import { CitationChip } from "./CitationChip";

/** One chip per cited page; chunks without a page are kept individually. */
function uniqueCitations(citations: SourceRef[] | null | undefined): SourceRef[] {
  const seen = new Set<string>();
  const result: SourceRef[] = [];
  for (const ref of citations ?? []) {
    const key = ref.page != null ? `page-${ref.page}` : `chunk-${ref.chunkId}`;
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(ref);
  }
  return result;
}

interface UserMessageProps {
  content: string;
  status?: OutgoingStatus | "sent";
  onRetry?: () => void;
  onDiscard?: () => void;
}

export const UserMessage = memo(function UserMessage({
  content,
  status = "sent",
  onRetry,
  onDiscard,
}: UserMessageProps) {
  const theme = useAppTheme();
  const styles = useThemedStyles(createStyles, theme);
  const failed = status === "failed";
  const sending = status === "sending";

  return (
    <View style={styles.userRow}>
      <View
        style={[
          styles.userBubble,
          sending && styles.userBubbleSending,
          failed && styles.userBubbleFailed,
        ]}
      >
        <Text selectable style={[styles.userText, failed && styles.userTextFailed]}>
          {content}
        </Text>
      </View>
      {sending ? (
        <View style={styles.statusRow} accessibilityLiveRegion="polite">
          <ActivityIndicator size="small" color={theme.colors.onSurfaceVariant} />
          <Text style={styles.statusText}>{i18n.t("chat.sending")}</Text>
        </View>
      ) : null}
      {failed ? (
        <View style={styles.statusRow} accessibilityLiveRegion="polite">
          <MaterialCommunityIcons
            name="alert-circle-outline"
            size={16}
            color={theme.colors.error}
          />
          <Text style={[styles.statusText, styles.failedText]}>{i18n.t("chat.failedToSend")}</Text>
          {onRetry ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={i18n.t("chat.retrySend")}
              testID="chat-bubble-retry"
              hitSlop={8}
              onPress={onRetry}
              style={({ pressed }) => [styles.statusAction, pressed && styles.statusActionPressed]}
            >
              <MaterialCommunityIcons name="refresh" size={14} color={theme.colors.primary} />
              <Text style={styles.statusActionText}>{i18n.t("common.retry")}</Text>
            </Pressable>
          ) : null}
          {onDiscard ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={i18n.t("chat.discardMessage")}
              hitSlop={8}
              onPress={onDiscard}
              style={({ pressed }) => [styles.statusAction, pressed && styles.statusActionPressed]}
            >
              <Text style={[styles.statusActionText, styles.discardText]}>
                {i18n.t("chat.discard")}
              </Text>
            </Pressable>
          ) : null}
        </View>
      ) : null}
    </View>
  );
});

interface AssistantMessageProps {
  message: Message;
  sourceId?: string | null;
  showFollowUps?: boolean;
  onFollowUp?: (suggestion: string) => void;
}

export const AssistantMessage = memo(function AssistantMessage({
  message,
  sourceId,
  showFollowUps,
  onFollowUp,
}: AssistantMessageProps) {
  const theme = useAppTheme();
  const styles = useThemedStyles(createStyles, theme);
  const grounding = message.grounding ? groundingMeta(theme, message.grounding) : null;
  const citations = sourceId ? uniqueCitations(message.citations) : [];
  const followUps = showFollowUps ? (message.suggestedFollowUps ?? []) : [];

  return (
    <View style={styles.assistantRow}>
      <View
        style={styles.assistantAvatar}
        accessibilityElementsHidden
        importantForAccessibility="no"
      >
        <MaterialCommunityIcons
          name="school-outline"
          size={16}
          color={theme.colors.onPrimaryContainer}
        />
      </View>
      <View style={styles.assistantBody}>
        <Text style={styles.assistantName}>{i18n.t("chat.assistantName")}</Text>
        <View style={styles.assistantBubble}>
          <MarkdownLiteText content={message.content} style={styles.assistantText} />
        </View>

        {grounding ? (
          <View style={[styles.groundingTag, { backgroundColor: grounding.background }]}>
            <MaterialCommunityIcons name={grounding.icon} size={14} color={grounding.foreground} />
            <Text style={[styles.groundingText, { color: grounding.foreground }]}>
              {i18n.t(grounding.labelKey)}
            </Text>
          </View>
        ) : null}

        {sourceId && citations.length > 0 ? (
          <View style={styles.section}>
            <Text style={styles.sectionLabel}>{i18n.t("chat.citations")}</Text>
            <View style={styles.chipRow}>
              {citations.map((ref, index) => (
                <CitationChip
                  key={`${ref.chunkId}-${ref.page ?? "none"}`}
                  sourceRef={ref}
                  sourceId={sourceId}
                  index={index}
                />
              ))}
            </View>
          </View>
        ) : null}

        {followUps.length > 0 ? (
          <View style={styles.section}>
            <Text style={styles.sectionLabel}>{i18n.t("chat.suggestions")}</Text>
            <View style={styles.followUps}>
              {followUps.map((suggestion) => (
                <Pressable
                  key={`follow-up-${suggestion}`}
                  accessibilityRole="button"
                  onPress={() => onFollowUp?.(suggestion)}
                  style={({ pressed }) => [styles.followUp, pressed && styles.followUpPressed]}
                >
                  <Text style={styles.followUpText}>{suggestion}</Text>
                  <MaterialCommunityIcons
                    name="arrow-top-right"
                    size={16}
                    color={theme.colors.primary}
                  />
                </Pressable>
              ))}
            </View>
          </View>
        ) : null}
      </View>
    </View>
  );
});

const createStyles = (theme: AppTheme) =>
  StyleSheet.create({
    userRow: {
      alignItems: "flex-end",
      marginVertical: 6,
      paddingLeft: 48,
    },
    userBubble: {
      backgroundColor: theme.colors.primary,
      paddingHorizontal: 14,
      paddingVertical: 10,
      borderRadius: tokens.radii.xl,
      borderBottomRightRadius: tokens.radii.sm / 2,
    },
    userBubbleSending: {
      opacity: 0.75,
    },
    userBubbleFailed: {
      backgroundColor: theme.colors.errorContainer,
    },
    userText: {
      fontSize: 15,
      lineHeight: 22,
      color: theme.colors.onPrimary,
    },
    userTextFailed: {
      color: theme.colors.onErrorContainer,
    },
    statusRow: {
      flexDirection: "row",
      alignItems: "center",
      flexWrap: "wrap",
      justifyContent: "flex-end",
      gap: 6,
      marginTop: 6,
    },
    statusText: {
      fontSize: 12,
      lineHeight: 16,
      color: theme.colors.onSurfaceVariant,
    },
    failedText: {
      color: theme.colors.error,
    },
    statusAction: {
      flexDirection: "row",
      alignItems: "center",
      gap: 4,
      minHeight: 28,
      paddingHorizontal: 8,
      borderRadius: tokens.radii.full,
    },
    statusActionPressed: {
      backgroundColor: theme.colors.surfaceVariant,
    },
    statusActionText: {
      fontSize: 12,
      lineHeight: 16,
      fontWeight: "600",
      color: theme.colors.primary,
    },
    discardText: {
      color: theme.colors.onSurfaceVariant,
    },
    assistantRow: {
      flexDirection: "row",
      alignItems: "flex-start",
      gap: 10,
      marginVertical: 8,
      paddingRight: 16,
    },
    assistantAvatar: {
      width: 28,
      height: 28,
      borderRadius: 14,
      marginTop: 2,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: theme.colors.primaryContainer,
    },
    assistantBody: {
      flex: 1,
      minWidth: 0,
      alignItems: "flex-start",
    },
    assistantName: {
      fontSize: 12,
      lineHeight: 16,
      fontWeight: "600",
      color: theme.colors.onSurfaceVariant,
      marginBottom: 4,
    },
    assistantBubble: {
      alignSelf: "stretch",
      backgroundColor: theme.colors.surfaceVariant,
      paddingHorizontal: 14,
      paddingTop: 10,
      paddingBottom: 6,
      borderRadius: tokens.radii.xl,
      borderTopLeftRadius: tokens.radii.sm / 2,
    },
    assistantText: {
      color: theme.colors.onSurface,
    },
    groundingTag: {
      flexDirection: "row",
      alignItems: "center",
      gap: 4,
      marginTop: 8,
      paddingHorizontal: 8,
      paddingVertical: 4,
      borderRadius: tokens.radii.full,
    },
    groundingText: {
      fontSize: 12,
      lineHeight: 16,
      fontWeight: "600",
    },
    section: {
      alignSelf: "stretch",
      marginTop: 12,
    },
    sectionLabel: {
      fontSize: 12,
      lineHeight: 16,
      fontWeight: "600",
      color: theme.colors.onSurfaceVariant,
      marginBottom: 6,
    },
    chipRow: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: 6,
    },
    followUps: {
      gap: 6,
    },
    followUp: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 8,
      minHeight: 44,
      paddingHorizontal: 14,
      paddingVertical: 10,
      borderRadius: tokens.radii.lg,
      borderWidth: 1,
      borderColor: theme.colors.outlineVariant,
      backgroundColor: theme.colors.background,
    },
    followUpPressed: {
      backgroundColor: theme.colors.surfaceVariant,
    },
    followUpText: {
      flex: 1,
      fontSize: 14,
      lineHeight: 20,
      color: theme.colors.onSurface,
    },
  });
