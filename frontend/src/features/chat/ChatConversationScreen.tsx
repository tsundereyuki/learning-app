import { getSource } from "@/api/endpoints/sources";
import type { Message } from "@/api/types";
import { useAuth } from "@/auth/AuthProvider";
import { ErrorState } from "@/components/ui/ErrorState";
import { Text } from "@/components/ui/Typography";
import i18n from "@/i18n";
import { type AppTheme, useAppTheme } from "@/theme/useAppTheme";
import { useThemedStyles } from "@/theme/useThemedStyles";
import { router, useLocalSearchParams } from "expo-router";
import { type ComponentRef, useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Keyboard,
  KeyboardAvoidingView,
  type ListRenderItem,
  Platform,
  Pressable,
  type TextInput as RNTextInput,
  StyleSheet,
  View,
} from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { conversationTitle } from "./chatDisplay";
import { Composer } from "./components/Composer";
import { ConversationEmptyState } from "./components/ConversationEmptyState";
import { ConversationHeader } from "./components/ConversationHeader";
import { DeleteConversationDialog } from "./components/DeleteConversationDialog";
import { AssistantMessage, UserMessage } from "./components/MessageItem";
import { TypingIndicator } from "./components/TypingIndicator";
import { type OutgoingMessage, useChatConversation } from "./hooks/useChatConversation";
import { useKeyboardVisible } from "./hooks/useKeyboardVisible";

type ListItem =
  | { kind: "message"; key: string; message: Message; isLatestAssistant: boolean }
  | { kind: "outgoing"; key: string; outgoing: OutgoingMessage };

/** Looks up the title of the document a conversation is about. */
function useSourceTitle(sourceId: string | null | undefined): string | null {
  const [title, setTitle] = useState<string | null>(null);
  useEffect(() => {
    if (!sourceId) {
      setTitle(null);
      return;
    }
    let active = true;
    getSource(sourceId)
      .then((source) => {
        if (active) setTitle(source.title || null);
      })
      .catch(() => {
        // The header falls back to a generic "document" label.
      });
    return () => {
      active = false;
    };
  }, [sourceId]);
  return title;
}

export default function ChatConversationScreen() {
  const theme = useAppTheme();
  const styles = useThemedStyles(createStyles, theme);
  const insets = useSafeAreaInsets();
  const keyboardVisible = useKeyboardVisible();
  const { isAuthenticated } = useAuth();
  const { conversationId, sourceId } = useLocalSearchParams<{
    conversationId?: string;
    sourceId?: string;
  }>();
  const chat = useChatConversation({ conversationId, sourceId });
  const { conversation, messages, outgoing, setDraft, send, retry, discard, remove } = chat;
  const sourceTitle = useSourceTitle(conversation?.sourceId);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const inputRef = useRef<ComponentRef<typeof RNTextInput>>(null);
  const listRef = useRef<FlatList<ListItem>>(null);

  // Inverted list: index 0 is the newest item and sits at the bottom.
  const items = useMemo<ListItem[]>(() => {
    const latestAssistantId = messages.find((message) => message.role === "assistant")?.id;
    const pendingItems: ListItem[] = [...outgoing].reverse().map((item) => ({
      kind: "outgoing",
      key: `outgoing-${item.clientMessageId}`,
      outgoing: item,
    }));
    const sentItems: ListItem[] = messages.map((message) => ({
      kind: "message",
      key: message.id,
      message,
      // Follow-up suggestions only make sense under the latest answer.
      isLatestAssistant: message.id === latestAssistantId && outgoing.length === 0,
    }));
    return [...pendingItems, ...sentItems];
  }, [messages, outgoing]);

  const focusWith = useCallback(
    (text: string) => {
      setDraft(text);
      inputRef.current?.focus();
    },
    [setDraft],
  );

  const handleSend = useCallback(() => {
    listRef.current?.scrollToOffset({ offset: 0, animated: true });
    void send();
  }, [send]);

  const handleBack = useCallback(() => {
    Keyboard.dismiss();
    if (router.canGoBack?.()) router.back();
    else router.replace("/(tabs)/chat");
  }, []);

  const handleConfirmDelete = useCallback(async () => {
    const deleted = await remove();
    if (!deleted) return;
    setConfirmingDelete(false);
    router.back();
  }, [remove]);

  const renderItem = useCallback<ListRenderItem<ListItem>>(
    ({ item }) => {
      if (item.kind === "outgoing") {
        const { outgoing: message } = item;
        return (
          <UserMessage
            content={message.content}
            status={message.status}
            onRetry={
              message.status === "failed" ? () => void retry(message.clientMessageId) : undefined
            }
            onDiscard={
              message.status === "failed" ? () => discard(message.clientMessageId) : undefined
            }
          />
        );
      }
      if (item.message.role === "user") return <UserMessage content={item.message.content} />;
      return (
        <AssistantMessage
          message={item.message}
          sourceId={conversation?.sourceId}
          showFollowUps={item.isLatestAssistant}
          onFollowUp={focusWith}
        />
      );
    },
    [retry, discard, conversation?.sourceId, focusWith],
  );

  if (!isAuthenticated) return null;

  const title = conversation ? conversationTitle(conversation) : i18n.t("navigation.chat");
  const subtitle = conversation?.sourceId
    ? (sourceTitle ?? i18n.t("chat.newChatWithSource"))
    : conversation
      ? i18n.t("chat.generalDescriptionShort")
      : null;
  const headerIcon = conversation?.sourceId ? "file-document-outline" : "message-text-outline";

  const header = (
    <ConversationHeader
      title={title}
      subtitle={subtitle}
      icon={conversation ? headerIcon : undefined}
      onBack={handleBack}
      onDelete={
        conversation
          ? () => {
              Keyboard.dismiss();
              chat.clearDeleteError();
              setConfirmingDelete(true);
            }
          : undefined
      }
      deleteDisabled={chat.deleting}
    />
  );

  if (chat.loading && !conversation) {
    return (
      <SafeAreaView style={styles.screen} edges={["top", "left", "right"]}>
        {header}
        <View style={styles.centered}>
          <ActivityIndicator color={theme.colors.primary} size="large" />
        </View>
      </SafeAreaView>
    );
  }

  if (chat.loadError || !conversation) {
    return (
      <SafeAreaView style={styles.screen} edges={["top", "left", "right"]}>
        {header}
        <View style={styles.centered}>
          <ErrorState error={chat.loadError} onRetry={chat.reload} style={styles.errorState} />
        </View>
      </SafeAreaView>
    );
  }

  const isEmpty = items.length === 0 && !chat.awaitingReply;

  const loadEarlierFooter = chat.hasEarlier ? (
    <View style={styles.earlier}>
      {chat.loadingEarlier ? (
        <ActivityIndicator size="small" color={theme.colors.onSurfaceVariant} />
      ) : (
        <Pressable
          accessibilityRole="button"
          onPress={() => void chat.loadEarlier()}
          style={({ pressed }) => [styles.earlierButton, pressed && styles.earlierPressed]}
        >
          <Text style={[styles.earlierText, chat.earlierError ? styles.earlierError : null]}>
            {i18n.t(chat.earlierError ? "chat.loadEarlierFailed" : "chat.loadEarlier")}
          </Text>
        </Pressable>
      )}
    </View>
  ) : undefined;

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <SafeAreaView style={styles.flex} edges={["top", "left", "right"]}>
        {header}
        <View style={styles.flex}>
          {isEmpty ? (
            <ConversationEmptyState hasSource={!!conversation.sourceId} onPickStarter={focusWith} />
          ) : (
            <FlatList
              ref={listRef}
              inverted
              data={items}
              keyExtractor={(item) => item.key}
              renderItem={renderItem}
              contentContainerStyle={styles.listContent}
              keyboardShouldPersistTaps="handled"
              keyboardDismissMode={Platform.OS === "ios" ? "interactive" : "on-drag"}
              ListHeaderComponent={chat.awaitingReply ? <TypingIndicator /> : undefined}
              ListFooterComponent={loadEarlierFooter}
              onEndReached={chat.earlierError ? undefined : () => void chat.loadEarlier()}
              onEndReachedThreshold={0.2}
              showsVerticalScrollIndicator={false}
            />
          )}
        </View>
        <Composer
          ref={inputRef}
          value={chat.draft}
          onChangeText={setDraft}
          onSend={handleSend}
          sending={chat.sending}
          disabled={chat.deleting}
          bottomInset={keyboardVisible ? 0 : insets.bottom}
        />
      </SafeAreaView>

      {confirmingDelete ? (
        <DeleteConversationDialog
          visible
          deleting={chat.deleting}
          error={chat.deleteError}
          onCancel={() => setConfirmingDelete(false)}
          onConfirm={() => void handleConfirmDelete()}
        />
      ) : null}
    </KeyboardAvoidingView>
  );
}

const createStyles = (theme: AppTheme) =>
  StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor: theme.colors.background,
    },
    flex: {
      flex: 1,
    },
    centered: {
      flex: 1,
      alignItems: "center",
      justifyContent: "center",
      padding: 24,
    },
    errorState: {
      alignSelf: "stretch",
    },
    listContent: {
      paddingHorizontal: 16,
      paddingVertical: 12,
    },
    earlier: {
      alignItems: "center",
      paddingVertical: 12,
    },
    earlierButton: {
      minHeight: 36,
      justifyContent: "center",
      paddingHorizontal: 14,
      borderRadius: 18,
    },
    earlierPressed: {
      backgroundColor: theme.colors.surfaceVariant,
    },
    earlierText: {
      fontSize: 13,
      fontWeight: "600",
      color: theme.colors.primary,
    },
    earlierError: {
      color: theme.colors.error,
    },
  });
