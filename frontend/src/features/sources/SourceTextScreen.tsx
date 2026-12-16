import { getSource, getSourceText } from "@/api/endpoints/sources";
import { queryKeys } from "@/api/queryKeys";
import type { SourceChunk } from "@/api/types";
import { useAuth } from "@/auth/AuthProvider";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import i18n from "@/i18n";
import { haptics } from "@/lib/haptics";
import { listPerformance } from "@/lib/listPerformance";
import { tokens } from "@/theme/tokens";
import { type AppTheme, useAppTheme } from "@/theme/useAppTheme";
import { useThemedStyles } from "@/theme/useThemedStyles";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { router, useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ActivityIndicator, FlatList, RefreshControl, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { ChunkCard } from "./components/ChunkCard";
import { TopBar } from "./components/TopBar";

const PAGE_SIZE = 50;
/** Stop paging for a linked chunk after this many pages, so a stale id cannot load everything. */
const MAX_PAGES_FOR_LINKED_CHUNK = 10;

export default function SourceTextScreen() {
  const theme = useAppTheme();
  const styles = useThemedStyles(createStyles, theme);
  const { isAuthenticated } = useAuth();
  const { id, chunk } = useLocalSearchParams<{ id: string; chunk?: string }>();
  const [highlightChunkId, setHighlightChunkId] = useState<string | null>(chunk ?? null);
  const [pulling, setPulling] = useState(false);
  const listRef = useRef<FlatList<SourceChunk>>(null);
  const scrolledTo = useRef<string | null>(null);

  useEffect(() => {
    if (chunk) {
      setHighlightChunkId(chunk);
      scrolledTo.current = null;
    }
  }, [chunk]);

  const sourceQuery = useQuery({
    queryKey: queryKeys.source(id),
    queryFn: () => getSource(id),
    enabled: Boolean(id) && isAuthenticated,
    staleTime: 60_000,
  });

  // The cursor lives in the query cache, so loading the next page does not
  // re-trigger the initial load.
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
  const pageCount = query.data?.pages.length ?? 0;

  // Bring a chunk opened from a citation into view, loading further pages until
  // it shows up.
  const linkedIndex = chunk ? chunks.findIndex((item) => item.id === chunk) : -1;
  useEffect(() => {
    if (!chunk || scrolledTo.current === chunk) return;
    if (linkedIndex >= 0) {
      scrolledTo.current = chunk;
      requestAnimationFrame(() =>
        listRef.current?.scrollToIndex({ index: linkedIndex, animated: true, viewPosition: 0.1 }),
      );
    } else if (hasNextPage && !isFetchingNextPage && pageCount < MAX_PAGES_FOR_LINKED_CHUNK) {
      void fetchNextPage();
    }
  }, [chunk, linkedIndex, hasNextPage, isFetchingNextPage, pageCount, fetchNextPage]);

  const onRefresh = useCallback(async () => {
    haptics.light();
    setPulling(true);
    try {
      await refetch();
    } finally {
      setPulling(false);
    }
  }, [refetch]);

  const onEndReached = useCallback(() => {
    if (hasNextPage && !isFetchingNextPage) void fetchNextPage();
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  const toggleHighlight = useCallback((chunkId: string) => {
    setHighlightChunkId((current) => (current === chunkId ? null : chunkId));
  }, []);

  const renderChunk = useCallback(
    ({ item }: { item: SourceChunk }) => (
      <ChunkCard
        chunk={item}
        highlighted={item.id === highlightChunkId}
        onPress={toggleHighlight}
      />
    ),
    [highlightChunkId, toggleHighlight],
  );

  if (!isAuthenticated) return null;

  return (
    <SafeAreaView style={styles.screen} edges={["top"]}>
      <TopBar
        title={i18n.t("source.sourceTextTitle")}
        subtitle={sourceQuery.data?.title}
        leading={{
          icon: "arrow-left",
          accessibilityLabel: i18n.t("source.goBack"),
          onPress: () => router.back(),
        }}
        bordered
      />

      {query.isPending ? (
        <View style={styles.centered} accessibilityLabel={i18n.t("common.loading")}>
          <ActivityIndicator color={theme.colors.primary} size="large" />
        </View>
      ) : query.isError && chunks.length === 0 ? (
        <View style={styles.centered}>
          <ErrorState error={query.error} onRetry={() => void refetch()} />
        </View>
      ) : (
        <FlatList
          {...listPerformance}
          ref={listRef}
          data={chunks}
          renderItem={renderChunk}
          keyExtractor={(item) => item.id}
          extraData={highlightChunkId}
          onEndReached={onEndReached}
          onEndReachedThreshold={0.5}
          onScrollToIndexFailed={({ index, averageItemLength }) => {
            listRef.current?.scrollToOffset({ offset: index * averageItemLength, animated: true });
          }}
          refreshControl={
            <RefreshControl
              refreshing={pulling}
              onRefresh={onRefresh}
              tintColor={theme.colors.primary}
            />
          }
          contentContainerStyle={styles.listContent}
          ItemSeparatorComponent={Separator}
          ListFooterComponent={
            isFetchingNextPage ? (
              <ActivityIndicator style={styles.footerSpinner} color={theme.colors.primary} />
            ) : undefined
          }
          ListEmptyComponent={
            <EmptyState
              icon={
                <MaterialCommunityIcons
                  name="text-box-remove-outline"
                  size={tokens.iconSize["2xl"]}
                  color={theme.colors.outline}
                />
              }
              title={i18n.t("source.noTextTitle")}
              description={i18n.t("source.noTextDesc")}
            />
          }
        />
      )}
    </SafeAreaView>
  );
}

function Separator() {
  return <View style={{ height: tokens.spacing.md }} />;
}

const createStyles = (theme: AppTheme) =>
  StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor: theme.colors.background,
    },
    centered: {
      flex: 1,
      justifyContent: "center",
      padding: tokens.layout.screenPadding,
    },
    listContent: {
      padding: tokens.layout.screenPadding,
      paddingBottom: tokens.spacing["4xl"],
      width: "100%",
      maxWidth: tokens.layout.maxContentWidth,
      alignSelf: "center",
    },
    footerSpinner: {
      marginVertical: tokens.spacing.xl,
    },
  });
