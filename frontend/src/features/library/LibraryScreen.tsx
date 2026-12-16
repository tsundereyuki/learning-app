import { localizeError } from "@/api/errors";
import type { MaterialSummary, Source } from "@/api/types";
import { useAuth } from "@/auth/AuthProvider";
import { Banner } from "@/components/ui/Banner";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { ErrorState } from "@/components/ui/ErrorState";
import i18n from "@/i18n";
import { listPerformance } from "@/lib/listPerformance";
import { tokens } from "@/theme/tokens";
import { useAppTheme } from "@/theme/useAppTheme";
import { router } from "expo-router";
import { useCallback } from "react";
import { FlatList, RefreshControl, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LibraryEmptyState } from "./components/LibraryEmptyState";
import { LoadMoreButton, ScreenHeader, SkeletonList } from "./components/ListPrimitives";
import { MaterialFilters } from "./components/MaterialFilters";
import { MaterialRow } from "./components/MaterialRow";
import { SearchField } from "./components/SearchField";
import { type SegmentOption, SegmentedTabs } from "./components/SegmentedTabs";
import { SourceRow } from "./components/SourceRow";
import { type LibraryTab, useLibrary } from "./useLibrary";

type Row = { kind: "source"; item: Source } | { kind: "material"; item: MaterialSummary };

const TAB_LABELS: Record<LibraryTab, string> = {
  sources: "library.tabSources",
  materials: "library.tabMaterials",
  saved: "library.tabSaved",
};

export default function LibraryScreen() {
  const theme = useAppTheme();
  const insets = useSafeAreaInsets();
  const { isAuthenticated } = useAuth();
  const library = useLibrary();
  const { activeTab, activeList, setDeleteTarget, toggleSaved, savingIds } = library;

  const renderItem = useCallback(
    ({ item: row }: { item: Row }) =>
      row.kind === "source" ? (
        <SourceRow
          source={row.item}
          showSize
          onPress={() => router.push(`/source/${row.item.id}`)}
          onDelete={() =>
            setDeleteTarget({ type: "source", id: row.item.id, title: row.item.title })
          }
        />
      ) : (
        <MaterialRow
          material={row.item}
          onPress={() => router.push(`/material/${row.item.id}`)}
          onToggleSave={() => void toggleSaved(row.item)}
          saving={savingIds.has(row.item.id)}
          onDelete={() =>
            setDeleteTarget({ type: "material", id: row.item.id, title: row.item.title })
          }
        />
      ),
    [setDeleteTarget, toggleSaved, savingIds],
  );

  if (!isAuthenticated) return null;

  const rows: Row[] =
    activeTab === "sources"
      ? library.sources.items.map((item) => ({ kind: "source", item }))
      : activeList.items.map((item) => ({ kind: "material", item: item as MaterialSummary }));

  const tabOptions: SegmentOption<LibraryTab>[] = (Object.keys(TAB_LABELS) as LibraryTab[]).map(
    (key) => ({ key, label: i18n.t(TAB_LABELS[key]) }),
  );

  const isInitialLoad = !activeList.loaded && activeList.items.length === 0;
  const listError = activeList.error;
  // With nothing to show, a load error replaces the list; otherwise the
  // stale list stays visible under an inline banner.
  const blockingError = listError && rows.length === 0 ? listError : null;
  const inlineError = library.actionError ?? (blockingError ? null : listError);

  const listEmpty = isInitialLoad ? (
    <SkeletonList count={4} />
  ) : blockingError ? (
    <ErrorState error={blockingError} onRetry={() => void library.onRefresh()} />
  ) : activeList.loading ? (
    <SkeletonList count={2} />
  ) : (
    <LibraryEmptyState
      tab={activeTab}
      filtered={library.hasFilters}
      onClearFilters={library.clearFilters}
    />
  );

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <View style={[styles.top, { paddingTop: insets.top + tokens.spacing.lg }]}>
        <View style={styles.padded}>
          <ScreenHeader title={i18n.t("navigation.library")} />
          <SegmentedTabs options={tabOptions} value={activeTab} onChange={library.selectTab} />
          <View style={styles.search}>
            <SearchField
              value={library.searchQuery}
              onChangeText={library.setSearchQuery}
              placeholder={i18n.t("library.searchPlaceholder")}
            />
          </View>
        </View>
        {activeTab === "materials" ? (
          <View style={styles.filters}>
            <MaterialFilters
              value={library.materialFilter}
              onChange={library.setMaterialFilter}
              savedOnly={library.savedOnly}
              onToggleSavedOnly={() => library.setSavedOnly((value) => !value)}
            />
          </View>
        ) : null}
      </View>

      <FlatList
        {...listPerformance}
        data={rows}
        keyExtractor={(row) => `${row.kind}-${row.item.id}`}
        renderItem={renderItem}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        contentContainerStyle={[
          styles.listContent,
          { paddingBottom: insets.bottom + tokens.spacing["3xl"] },
        ]}
        refreshControl={
          <RefreshControl
            refreshing={library.refreshing}
            onRefresh={library.onRefresh}
            tintColor={theme.colors.primary}
            colors={[theme.colors.primary]}
          />
        }
        ListHeaderComponent={
          inlineError ? (
            <Banner variant="error" message={localizeError(inlineError)} style={styles.banner} />
          ) : undefined
        }
        ListEmptyComponent={listEmpty}
        ListFooterComponent={
          activeList.hasMore && rows.length > 0 ? (
            <LoadMoreButton
              label={i18n.t("library.loadMore")}
              loading={activeList.loadingMore}
              onPress={() => void activeList.loadMore()}
            />
          ) : undefined
        }
        onEndReachedThreshold={0.4}
        onEndReached={() => {
          if (activeList.hasMore && !activeList.loading) void activeList.loadMore();
        }}
      />

      <ConfirmDialog
        visible={library.deleteTarget !== null}
        title={
          library.deleteTarget?.type === "source"
            ? i18n.t("source.deleteConfirmTitle")
            : i18n.t("material.deleteTitle")
        }
        message={
          library.deleteTarget?.type === "source"
            ? i18n.t("source.deleteConfirmDesc")
            : i18n.t("material.deleteDesc")
        }
        confirmLabel={library.deleting ? i18n.t("common.loading") : i18n.t("common.delete")}
        cancelLabel={i18n.t("common.cancel")}
        onConfirm={() => void library.confirmDelete()}
        onCancel={library.cancelDelete}
        isDestructive
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  top: { paddingBottom: tokens.spacing.md },
  padded: { paddingHorizontal: tokens.layout.screenPadding },
  search: { marginTop: tokens.spacing.md },
  filters: { marginTop: tokens.spacing.md },
  listContent: {
    flexGrow: 1,
    paddingHorizontal: tokens.layout.screenPadding,
    paddingTop: tokens.spacing.xs,
  },
  banner: { marginBottom: tokens.spacing.md },
});
