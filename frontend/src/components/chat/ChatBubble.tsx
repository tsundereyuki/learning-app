import type { Grounding, Message } from "@/api/types";
import { SourceRefChip } from "@/components/source/SourceRefChip";
import { Badge, type BadgeTone, Chip } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Buttons";
import { Icon, type IconName } from "@/components/ui/Icon";
import { Text } from "@/components/ui/Typography";
import { tokens } from "@/theme/tokens";
import { useAppTheme } from "@/theme/useAppTheme";
import { useTranslation } from "react-i18next";
import { ActivityIndicator, type StyleProp, StyleSheet, View, type ViewStyle } from "react-native";

/**
 * Delivery state of a chat bubble.
 * - `sent`     the server accepted the message (default)
 * - `sending`  optimistic bubble while the request is in flight
 * - `failed`   the request failed; the bubble offers a Retry action
 */
export type ChatBubbleStatus = "sent" | "sending" | "failed";

const GROUNDING: Record<Grounding, { labelKey: string; tone: BadgeTone; icon: IconName }> = {
  source: { labelKey: "chat.groundingSource", tone: "info", icon: "file-document-outline" },
  general: { labelKey: "chat.groundingGeneral", tone: "primary", icon: "earth" },
  mixed: { labelKey: "chat.groundingMixed", tone: "warning", icon: "layers-outline" },
  insufficient_source: {
    labelKey: "chat.groundingInsufficient",
    tone: "error",
    icon: "alert-circle-outline",
  },
};

interface ChatBubbleProps {
  message: Message;
  status?: ChatBubbleStatus;
  /** Id of the source the conversation is grounded in (used by citations). */
  sourceId?: string | null;
  /** Called when the user taps Retry on a failed bubble. */
  onRetry?: () => void;
  /** Called when a suggested follow-up chip is tapped. */
  onFollowUpPress?: (suggestion: string) => void;
  style?: StyleProp<ViewStyle>;
}

export function ChatBubble({
  message,
  status = "sent",
  sourceId,
  onRetry,
  onFollowUpPress,
  style,
}: ChatBubbleProps) {
  const { colors } = useAppTheme();
  const { t } = useTranslation();
  const isUser = message.role === "user";
  const isSending = status === "sending";
  const isFailed = status === "failed";
  const grounding = !isUser && message.grounding ? GROUNDING[message.grounding] : null;
  const citations = !isUser && sourceId ? (message.citations ?? []) : [];
  const followUps = !isUser ? (message.suggestedFollowUps ?? []) : [];

  return (
    <View style={[styles.wrapper, isUser ? styles.alignEnd : styles.alignStart, style]}>
      <View
        style={[
          styles.bubble,
          isUser
            ? [styles.userBubble, { backgroundColor: colors.primary }]
            : [
                styles.assistantBubble,
                { backgroundColor: colors.surface, borderColor: colors.outlineVariant },
              ],
          isFailed && { borderWidth: 1, borderColor: colors.error },
          isSending && styles.sending,
        ]}
      >
        <Text
          selectable
          variant="body"
          style={{ color: isUser ? colors.onPrimary : colors.onSurface }}
        >
          {message.content}
        </Text>

        {grounding ? (
          <Badge
            label={t(grounding.labelKey)}
            tone={grounding.tone}
            icon={grounding.icon}
            style={styles.groundingBadge}
          />
        ) : null}

        {citations.length ? (
          <View style={styles.citations}>
            {citations.map((ref) => (
              <SourceRefChip
                key={`${ref.chunkId}-${ref.page ?? "null"}`}
                sourceRef={ref}
                sourceId={sourceId}
              />
            ))}
          </View>
        ) : null}
      </View>

      {/* Status lives outside the bubble so it stays readable on the primary color. */}
      {isSending ? (
        <View style={styles.statusRow} accessibilityLabel={t("chat.sending")}>
          <ActivityIndicator size="small" color={colors.onSurfaceVariant} />
          <Text variant="caption" tone="muted">
            {t("chat.sending")}
          </Text>
        </View>
      ) : null}

      {isFailed ? (
        <View style={styles.statusRow} accessibilityRole="alert">
          <Icon name="alert-circle-outline" size="sm" color="error" />
          <Text variant="caption" tone="error" style={styles.failedText}>
            {t("chat.failedToSend")}
          </Text>
          {onRetry ? (
            <Button
              variant="ghost"
              size="sm"
              icon="refresh"
              label={t("common.retry")}
              accessibilityLabel={t("chat.retrySend")}
              onPress={onRetry}
              testID="chat-bubble-retry"
            />
          ) : null}
        </View>
      ) : null}

      {followUps.length ? (
        <View style={styles.followUps}>
          {followUps.map((suggestion, index) => (
            <Chip
              // Suggestions can repeat, so the index keeps keys unique.
              key={`suggestion-${index}-${suggestion}`}
              label={suggestion}
              icon="message-reply-text-outline"
              onPress={onFollowUpPress ? () => onFollowUpPress(suggestion) : undefined}
            />
          ))}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { marginBottom: tokens.spacing.md, maxWidth: "100%" },
  alignEnd: { alignItems: "flex-end" },
  alignStart: { alignItems: "flex-start" },
  bubble: {
    maxWidth: "85%",
    paddingHorizontal: tokens.spacing.md + 2,
    paddingVertical: tokens.spacing.sm + 2,
    borderRadius: tokens.radii.lg,
    gap: tokens.spacing.sm,
  },
  userBubble: { borderBottomRightRadius: tokens.radii.xs },
  assistantBubble: { borderWidth: 1, borderBottomLeftRadius: tokens.radii.xs },
  sending: { opacity: 0.7 },
  groundingBadge: { marginTop: tokens.spacing.xxs },
  citations: { flexDirection: "row", flexWrap: "wrap", gap: tokens.spacing.xs },
  statusRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: tokens.spacing.xs,
    marginTop: tokens.spacing.xs,
  },
  failedText: { flexShrink: 1 },
  followUps: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: tokens.spacing.sm,
    marginTop: tokens.spacing.sm,
    maxWidth: "90%",
  },
});
