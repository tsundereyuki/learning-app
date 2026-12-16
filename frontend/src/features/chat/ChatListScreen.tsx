import { createConversation } from "@/api/endpoints/chat";
import type { Conversation } from "@/api/types";
import { useAuth } from "@/auth/AuthProvider";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { Text } from "@/components/ui/Typography";
import i18n from "@/i18n";
import { haptics } from "@/lib/haptics";
import { listPerformance } from "@/lib/listPerformance";
import { type AppTheme, useAppTheme } from "@/theme/useAppTheme";
import { useThemedStyles } from "@/theme/useThemedStyles";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { router } from "expo-router";
import { type ReactNode, useCallback, useRef, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ConversationRow } from "./components/ConversationRow";
import { NewChatSheet } from "./components/NewChatSheet";
import { useConversationList } from "./hooks/useConversationList";
import { useUsableSources } from "./hooks/useUsableSources";

/** Space reserved for the floating tab bar below the list. */
const TAB_BAR_CLEARANCE = 96;

export default function ChatScreen() {
  const theme = useAppTheme();
  const styles = useThemedStyles(createStyles, theme);
  const insets = useSafeAreaInsets();
  const { isAuthenticated } = useAuth();
  const inbox = useConversationList();
  const { sources, loading: sourcesLoading, load: loadSources } = useUsableSources();
  const [sheetVisible, setSheetVisible] = useState(false);
  const [creatingKey, setCreatingKey] = useState<string | null>(null);
  const [createError, setCreateError] = useState<unknown>(null);
  const creatingRef = useRef(false);

  const openSheet = useCallback(() => {
    setCreateError(null);
    setSheetVisible(true);
    // Refresh so documents imported since the last visit are offered too.
    void loadSources();
  }, [loadSources]);

  const startChat = useCallback(async (sourceId?: string) => {
    if (creatingRef.current) return;
    creatingRef.current = true;
    setCreatingKey(sourceId ?? "general");
    setCreateError(null);
    haptics.light();
    try {
      const conversation = await createConversation(sourceId ? { sourceId } : {});
      setSheetVisible(false);
      router.push(`/chat/${conversation.id}`);
    } catch (err) {
      setCreateError(err);
      haptics.error();
    } finally {
      creatingRef.current = false;
      setCreatingKey(null);
    }
  }, []);

  const openConversation = useCallback((conversation: Conversation) => {
    router.push(`/chat/${conversation.id}`);
  }, []);

  const renderItem = useCallback(
    ({ item }: { item: Conversation }) => (
      <ConversationRow conversation={item} onPress={openConversation} />
    ),
    [openConversation],
  );

  if (!isAuthenticated) return null;

  const { conversations, loading, loaded, refreshing, error } = inbox;
  const showError = !!error && conversations.length === 0;

  let body: ReactNode;
  if (loading && !loaded && !error) {
    body = (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
      </View>
    );
  } else if (showError) {
    body = (
      <View style={styles.centered}>
        <ErrorState error={error} onRetry={inbox.retry} style={styles.stretch} />
      </View>
    );
  } else {
    body = (
      <FlatList
        {...listPerformance}
        data={conversations}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        contentContainerStyle={[
          styles.listContent,
          { paddingBottom: TAB_BAR_CLEARANCE + insets.bottom },
          conversations.length === 0 && styles.listContentEmpty,
        ]}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={inbox.refresh}
            tintColor={theme.colors.primary}
            colors={[theme.colors.primary]}
          />
        }
        ListHeaderComponent={
          error ? (
            <View style={styles.inlineError} accessibilityRole="alert">
              <MaterialCommunityIcons
                name="cloud-alert-outline"
                size={16}
                color={theme.colors.onErrorContainer}
              />
              <Text style={styles.inlineErrorText}>{i18n.t("chat.refreshFailed")}</Text>
            </View>
          ) : undefined
        }
        ListEmptyComponent={
          <EmptyState
            style={styles.empty}
            icon={
              <View style={styles.emptyIcon}>
                <MaterialCommunityIcons
                  name="message-text-outline"
                  size={28}
                  color={theme.colors.onPrimaryContainer}
                />
              </View>
            }
            title={i18n.t("chat.emptyInboxTitle")}
            description={i18n.t("chat.emptyInboxDescription")}
            actionLabel={i18n.t("chat.newChat")}
            onAction={openSheet}
          />
        }
      />
    );
  }

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <View style={styles.headerText}>
          <Text accessibilityRole="header" style={styles.title}>
            {i18n.t("navigation.chat")}
          </Text>
          <Text style={styles.subtitle}>{i18n.t("chat.inboxSubtitle")}</Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={i18n.t("chat.startNewChat")}
          onPress={openSheet}
          style={({ pressed }) => [styles.newButton, pressed && styles.newButtonPressed]}
        >
          <MaterialCommunityIcons
            name="square-edit-outline"
            size={22}
            color={theme.colors.onPrimary}
          />
        </Pressable>
      </View>

      {body}

      <NewChatSheet
        visible={sheetVisible}
        sources={sources}
        sourcesLoading={sourcesLoading}
        creatingKey={creatingKey}
        createError={createError}
        onSelect={(sourceId) => void startChat(sourceId)}
        onClose={() => setSheetVisible(false)}
      />
    </View>
  );
}

const createStyles = (theme: AppTheme) =>
  StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor: theme.colors.background,
    },
    header: {
      flexDirection: "row",
      alignItems: "center",
      gap: 16,
      paddingHorizontal: 20,
      paddingTop: 12,
      paddingBottom: 12,
    },
    headerText: {
      flex: 1,
    },
    title: {
      fontSize: 28,
      lineHeight: 36,
      fontWeight: "700",
      color: theme.colors.onSurface,
    },
    subtitle: {
      fontSize: 14,
      lineHeight: 20,
      color: theme.colors.onSurfaceVariant,
    },
    newButton: {
      width: 44,
      height: 44,
      borderRadius: 22,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: theme.colors.primary,
    },
    newButtonPressed: {
      opacity: 0.85,
    },
    centered: {
      flex: 1,
      alignItems: "center",
      justifyContent: "center",
      paddingHorizontal: 20,
    },
    stretch: {
      alignSelf: "stretch",
    },
    listContent: {
      paddingTop: 4,
    },
    listContentEmpty: {
      flexGrow: 1,
    },
    separator: {
      height: StyleSheet.hairlineWidth,
      marginLeft: 76,
      backgroundColor: theme.colors.outlineVariant,
    },
    inlineError: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
      marginHorizontal: 20,
      marginBottom: 8,
      paddingHorizontal: 12,
      paddingVertical: 10,
      borderRadius: 12,
      backgroundColor: theme.colors.errorContainer,
    },
    inlineErrorText: {
      flex: 1,
      fontSize: 13,
      lineHeight: 18,
      color: theme.colors.onErrorContainer,
    },
    empty: {
      flex: 1,
      marginVertical: 0,
    },
    emptyIcon: {
      width: 56,
      height: 56,
      borderRadius: 28,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: theme.colors.primaryContainer,
    },
  });
