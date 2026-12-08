import { getSourceText } from "@/api/endpoints/sources";
import { queryKeys } from "@/api/queryKeys";
import type { SourceChunk } from "@/api/types";
import { useAuth } from "@/auth/AuthProvider";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { MarkdownLiteText } from "@/components/ui/MarkdownLiteText";
import { Text } from "@/components/ui/Typography";
import i18n from "@/i18n";
import { haptics } from "@/lib/haptics";
import { useAppTheme as useTheme } from "@/theme/useAppTheme";
import { useThemedStyles } from "@/theme/useThemedStyles";
import { useInfiniteQuery } from "@tanstack/react-query";
import { router, useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import { FlatList, RefreshControl, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { createStyles } from "./SourceTextScreen.styles";

const PAGE_SIZE = 50;

export default function SourceTextScreen() {
  const theme = useTheme();
  const styles = useThemedStyles(createStyles, theme);
  const { isAuthenticated } = useAuth();
  const { id, chunk } = useLocalSearchParams<{ id: string; chunk?: string }>();
  const [highlightChunkId, setHighlightChunkId] = useState<string | null>(chunk ?? null);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    if (chunk) setHighlightChunkId(chunk);
  }, [chunk]);

  // The cursor lives in the query cache, so loading the next page no longer
  // re-triggers the initial load (which used to reset the list to page one).
  const query = useInfiniteQuery({
    queryKey: queryKeys.sourceText(id),
    queryFn: ({ pageParam }) =>
      getSourceText(id, { limit: PAGE_SIZE, cursor: pageParam ?? undefined }),
    initialPageParam: null as string | null,
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
    enabled: Boolean(id) && isAuthenticated,
  });

  const chunks = useMemo(() => query.data?.pages.flatMap((page) => page.items) ?? [], [query.data]);

  const { refetch, hasNextPage, isFetchingNextPage, fetchNextPage } = query;

  const onRefresh = useCallback(async () => {
    haptics.light();
    setRefreshing(true);
    try {
      await refetch();
    } finally {
      setRefreshing(false);
    }
  }, [refetch]);

  const onEndReached = useCallback(() => {
    if (hasNextPage && !isFetchingNextPage) void fetchNextPage();
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  const renderChunk = ({ item }: { item: SourceChunk }) => {
    const isHighlighted = item.id === highlightChunkId;
    return (
      <TouchableOpacity
        style={styles.chunkItem}
        onPress={() => setHighlightChunkId(item.id)}
        activeOpacity={0.8}
      >
        <View style={styles.chunkHeader}>
          <Text style={[{ color: theme.colors.onSurface }, styles.chunkIndex]}>c{item.index}</Text>
          {item.page !== null && (
            <Text style={[{ color: theme.colors.onSurface }, styles.chunkPage]}>p{item.page}</Text>
          )}
        </View>
        <MarkdownLiteText
          content={item.text}
          style={{
            ...styles.chunkText,
            color: theme.colors.onSurface,
            ...(isHighlighted && {
              backgroundColor: theme.colors.warningContainer,
              color: theme.colors.onWarningContainer,
              borderRadius: 4,
              padding: 4,
            }),
          }}
          selectable
        />
      </TouchableOpacity>
    );
  };

  if (!isAuthenticated) return null;

  return (
    <SafeAreaView style={[{ backgroundColor: theme.colors.background }, styles.container]}>
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.closeButton}
          onPress={() => router.back()}
          accessibilityLabel={i18n.t("common.close")}
        >
          <Text style={[{ color: theme.colors.onSurfaceVariant, fontSize: 20 }]}>✕</Text>
        </TouchableOpacity>
        <Text style={[{ color: theme.colors.onSurface }, styles.headerTitle]}>
          {i18n.t("source.sourceTextTitle")}
        </Text>
        <View style={{ width: 40 }} />
      </View>

      {query.isPending ? (
        <View style={styles.loadingContainer}>
          <Text style={[{ color: theme.colors.onSurfaceVariant }]}>{i18n.t("common.loading")}</Text>
        </View>
      ) : query.isError && chunks.length === 0 ? (
        <ErrorState error={query.error} onRetry={() => void refetch()} />
      ) : (
        <FlatList
          data={chunks}
          renderItem={renderChunk}
          keyExtractor={(item) => item.id}
          onEndReached={onEndReached}
          onEndReachedThreshold={0.5}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
          contentContainerStyle={{ paddingBottom: 20 }}
          ListEmptyComponent={
            <EmptyState
              style={styles.emptyState}
              illustration="📄"
              title={i18n.t("common.empty")}
              description={i18n.t("common.empty")}
            />
          }
        />
      )}
    </SafeAreaView>
  );
}
