import { deleteMaterial, getMaterials, updateMaterial } from "@/api/endpoints/materials";
import { deleteSource, getSources } from "@/api/endpoints/sources";
import type { MaterialSummary, MaterialType, Source } from "@/api/types";
import { useAuth } from "@/auth/AuthProvider";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { Text, TextInput } from "@/components/ui/Typography";
import { materialTypeIcon } from "@/features/materials/materialDisplay";
import {
  isSourceUsable,
  sourceKindIcon,
  sourceStatusColors,
} from "@/features/sources/sourceDisplay";
import i18n from "@/i18n";
import { formatBytes, formatDate } from "@/lib/format";
import { haptics } from "@/lib/haptics";
import { useAppTheme as useTheme } from "@/theme/useAppTheme";
import { useThemedStyles } from "@/theme/useThemedStyles";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { RefreshControl, ScrollView, TouchableOpacity, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { createStyles } from "./LibraryScreen.styles";
import { usePagedList } from "./usePagedList";

type TabType = "sources" | "materials" | "saved";
type MaterialFilterType = "all" | MaterialType;

const PAGE_SIZE = 20;
const SEARCH_DEBOUNCE_MS = 300;
/** Sources that are still being processed are refreshed at this interval. */
const PROCESSING_POLL_MS = 4000;

const TABS: { key: TabType; label: string }[] = [
  { key: "sources", label: "library.tabSources" },
  { key: "materials", label: "library.tabMaterials" },
  { key: "saved", label: "library.tabSaved" },
];

const MATERIAL_FILTERS: { key: MaterialFilterType; label: string }[] = [
  { key: "all", label: "common.filter" },
  { key: "summary", label: "enums.materialTypes.summary" },
  { key: "flashcards", label: "enums.materialTypes.flashcards" },
  { key: "quiz", label: "enums.materialTypes.quiz" },
];

type DeleteTarget = { type: "source" | "material"; id: string };

export default function LibraryScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const styles = useThemedStyles(createStyles, theme);
  const { isAuthenticated } = useAuth();
  const [activeTab, setActiveTab] = useState<TabType>("sources");
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [materialFilter, setMaterialFilter] = useState<MaterialFilterType>("all");
  const [showSavedOnly, setShowSavedOnly] = useState(false);
  const [actionError, setActionError] = useState<unknown>(null);
  const [deleteTarget, setDeleteTarget] = useState<DeleteTarget | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [savingIds, setSavingIds] = useState<ReadonlySet<string>>(new Set());

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedQuery(searchQuery.trim()), SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const q = debouncedQuery || undefined;

  const fetchSourcesPage = useCallback(
    (cursor?: string) => getSources({ q, limit: PAGE_SIZE, cursor }),
    [q],
  );
  // The saved tab lists saved materials of every type.
  const savedTab = activeTab === "saved";
  const fetchMaterialsPage = useCallback(
    (cursor?: string) =>
      getMaterials({
        type: savedTab || materialFilter === "all" ? undefined : materialFilter,
        saved: savedTab || showSavedOnly || undefined,
        q,
        limit: PAGE_SIZE,
        cursor,
      }),
    [savedTab, materialFilter, showSavedOnly, q],
  );

  const sources = usePagedList<Source>(fetchSourcesPage);
  const materials = usePagedList<MaterialSummary>(fetchMaterialsPage);
  const activeList = activeTab === "sources" ? sources : materials;
  const { refresh: refreshActive } = activeList;

  // Reload when the screen gains focus or the tab / search / filters change.
  useFocusEffect(
    useCallback(() => {
      void refreshActive();
    }, [refreshActive]),
  );

  // Keep processing sources up to date without polling an idle library.
  const hasProcessingSources = sources.items.some(
    (source) => source.status === "queued" || source.status === "processing",
  );
  const refreshSources = sources.refresh;
  useFocusEffect(
    useCallback(() => {
      if (activeTab !== "sources" || !hasProcessingSources) return;
      const timer = setInterval(() => void refreshSources(), PROCESSING_POLL_MS);
      return () => clearInterval(timer);
    }, [activeTab, hasProcessingSources, refreshSources]),
  );

  const onRefresh = useCallback(async () => {
    haptics.light();
    setRefreshing(true);
    setActionError(null);
    try {
      await refreshActive();
    } finally {
      setRefreshing(false);
    }
  }, [refreshActive]);

  const setMaterials = materials.setItems;
  const setSources = sources.setItems;

  const toggleSaved = useCallback(
    async (material: MaterialSummary) => {
      if (savingIds.has(material.id)) return;
      setSavingIds((prev) => new Set(prev).add(material.id));
      try {
        const updated = await updateMaterial(material.id, { isSaved: !material.isSaved });
        setMaterials((prev) =>
          savedTab && !updated.isSaved
            ? prev.filter((m) => m.id !== material.id)
            : prev.map((m) => (m.id === material.id ? { ...m, isSaved: updated.isSaved } : m)),
        );
        haptics.light();
      } catch (cause) {
        setActionError(cause);
      } finally {
        setSavingIds((prev) => {
          const next = new Set(prev);
          next.delete(material.id);
          return next;
        });
      }
    },
    [savingIds, savedTab, setMaterials],
  );

  const confirmDelete = useCallback(async () => {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    try {
      if (deleteTarget.type === "source") {
        await deleteSource(deleteTarget.id);
        setSources((prev) => prev.filter((s) => s.id !== deleteTarget.id));
      } else {
        await deleteMaterial(deleteTarget.id);
        setMaterials((prev) => prev.filter((m) => m.id !== deleteTarget.id));
      }
      haptics.success();
    } catch (cause) {
      setActionError(cause);
    } finally {
      setDeleting(false);
      setDeleteTarget(null);
    }
  }, [deleteTarget, deleting, setSources, setMaterials]);

  if (!isAuthenticated) return null;

  const renderFilterChip = (key: string, label: string, active: boolean, onPress: () => void) => (
    <TouchableOpacity
      key={key}
      style={[styles.filterChip, active ? styles.filterChipActive : styles.filterChipInactive]}
      onPress={onPress}
      accessibilityState={{ selected: active }}
    >
      <Text
        style={[
          styles.filterChipText,
          { color: active ? theme.colors.surface : theme.colors.onSurface },
        ]}
      >
        {label}
      </Text>
    </TouchableOpacity>
  );

  const renderLoadMore = (hasMore: boolean, loadMore: () => void) =>
    hasMore ? (
      <TouchableOpacity
        style={{ padding: 16, alignItems: "center" }}
        onPress={loadMore}
        disabled={refreshing || activeList.loading}
      >
        <Text style={[{ color: theme.colors.primary, fontWeight: "600" }]}>
          {i18n.t("common.viewAll")}
        </Text>
      </TouchableOpacity>
    ) : null;

  const renderSource = (source: Source) => {
    const statusColors = sourceStatusColors(theme, source.status);
    const usable = isSourceUsable(source.status);
    return (
      <View
        key={source.id}
        style={[
          styles.itemCard,
          { backgroundColor: theme.colors.surface, borderColor: theme.colors.outlineVariant },
        ]}
      >
        <View style={styles.itemHeader}>
          <View style={[styles.itemIcon, { backgroundColor: theme.colors.primaryContainer }]}>
            <Text style={[{ color: theme.colors.onSurface }, { fontSize: 22 }]}>
              {sourceKindIcon(source.kind)}
            </Text>
          </View>
          <View style={styles.itemInfo}>
            <Text style={[styles.itemTitle, { color: theme.colors.onSurface }]} numberOfLines={2}>
              {source.title}
            </Text>
            <View style={styles.itemMeta}>
              <Text style={[{ color: theme.colors.onSurfaceVariant }]}>
                {formatDate(source.createdAt, i18n.language as "th" | "en")}
              </Text>
              <Text style={[{ color: theme.colors.onSurfaceVariant }]}>
                {i18n.t("source.pagesCount", { count: source.pageCount })}
              </Text>
              <Text style={[{ color: theme.colors.onSurfaceVariant }]}>
                {formatBytes(source.sizeBytes)}
              </Text>
            </View>
          </View>
          <View style={[styles.statusBadge, { backgroundColor: statusColors.bg }]}>
            <Text style={{ color: statusColors.text }}>
              {i18n.t(`enums.sourceStatuses.${source.status}`)}
            </Text>
          </View>
        </View>
        <View style={styles.itemActions}>
          <TouchableOpacity
            style={[styles.actionButton, styles.actionButtonSecondary]}
            onPress={() => router.push(`/source/${source.id}`)}
            activeOpacity={0.9}
          >
            <Text style={[styles.actionButtonText, { color: theme.colors.primary }]}>
              {i18n.t("common.viewAll")}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.actionButton, styles.actionButtonPrimary, !usable && { opacity: 0.45 }]}
            disabled={!usable}
            onPress={() => router.push(`/source/${source.id}/generate?type=summary`)}
            activeOpacity={0.9}
          >
            <Text style={[styles.actionButtonText, { color: theme.colors.onPrimary }]}>
              {i18n.t("source.generateSummary")}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.actionButton,
              styles.actionButtonSecondary,
              { borderColor: theme.colors.error },
            ]}
            onPress={() => setDeleteTarget({ type: "source", id: source.id })}
            activeOpacity={0.9}
          >
            <Text style={[styles.actionButtonText, { color: theme.colors.error }]}>
              {i18n.t("common.delete")}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  const renderMaterial = (material: MaterialSummary) => (
    <View
      key={material.id}
      style={[
        styles.itemCard,
        { backgroundColor: theme.colors.surface, borderColor: theme.colors.outlineVariant },
      ]}
    >
      <View style={styles.itemHeader}>
        <View style={[styles.itemIcon, { backgroundColor: `${theme.colors.secondary}20` }]}>
          <Text style={[{ color: theme.colors.onSurface }, { fontSize: 22 }]}>
            {materialTypeIcon(material.type)}
          </Text>
        </View>
        <View style={styles.itemInfo}>
          <Text style={[styles.itemTitle, { color: theme.colors.onSurface }]} numberOfLines={2}>
            {material.title}
          </Text>
          <View style={styles.itemMeta}>
            <Text style={[{ color: theme.colors.onSurfaceVariant }]}>
              {i18n.t(`enums.materialTypes.${material.type}`)}
            </Text>
            <Text style={[{ color: theme.colors.onSurfaceVariant }]}>
              {i18n.t(
                material.type === "flashcards" ? "material.cardsCount" : "material.questionsCount",
                { count: material.itemCount },
              )}
            </Text>
            {material.isSaved && (
              <Text style={[{ color: theme.colors.primary, fontWeight: "600" }]}>⭐</Text>
            )}
            {material.generatedBy.mode === "fixture" && (
              <Text style={[{ color: theme.colors.onSurface }, styles.fixtureBadge]}>FIXTURE</Text>
            )}
          </View>
        </View>
      </View>
      <View style={styles.itemActions}>
        <TouchableOpacity
          style={[styles.actionButton, styles.actionButtonSecondary]}
          onPress={() => router.push(`/material/${material.id}`)}
          activeOpacity={0.9}
        >
          <Text style={[styles.actionButtonText, { color: theme.colors.primary }]}>
            {i18n.t("common.viewAll")}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[
            styles.actionButton,
            material.isSaved ? styles.actionButtonPrimary : styles.actionButtonSecondary,
          ]}
          onPress={() => void toggleSaved(material)}
          disabled={savingIds.has(material.id)}
          accessibilityState={{ selected: material.isSaved, busy: savingIds.has(material.id) }}
          activeOpacity={0.9}
        >
          <Text
            style={[
              styles.actionButtonText,
              { color: material.isSaved ? theme.colors.surface : theme.colors.primary },
            ]}
          >
            {i18n.t("common.save")}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[
            styles.actionButton,
            styles.actionButtonSecondary,
            { borderColor: theme.colors.error },
          ]}
          onPress={() => setDeleteTarget({ type: "material", id: material.id })}
          activeOpacity={0.9}
        >
          <Text style={[styles.actionButtonText, { color: theme.colors.error }]}>
            {i18n.t("common.delete")}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  const emptyState =
    activeTab === "sources" ? (
      <EmptyState
        style={styles.emptyState}
        icon="📷"
        title={i18n.t("library.emptySources")}
        description={i18n.t("library.emptySources")}
        actionLabel={i18n.t("home.scanAction")}
        onAction={() => router.push("/capture")}
      />
    ) : activeTab === "materials" ? (
      <EmptyState
        style={styles.emptyState}
        icon="📄"
        title={i18n.t("library.emptyMaterials")}
        description={i18n.t("library.emptyMaterials")}
        actionLabel={i18n.t("home.scanAction")}
        onAction={() => router.push("/capture")}
      />
    ) : (
      <EmptyState
        style={styles.emptyState}
        icon="⭐"
        title={i18n.t("library.emptySaved")}
        description={i18n.t("library.emptySaved")}
      />
    );

  const listError = actionError ?? activeList.error;
  const showEmpty = activeList.items.length === 0 && !activeList.loading;

  return (
    <ScrollView
      contentInsetAdjustmentBehavior="never"
      contentContainerStyle={{ paddingTop: insets.top + 16, paddingBottom: insets.bottom + 104 }}
      style={[styles.container, { backgroundColor: theme.colors.background }]}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      <View style={styles.header}>
        <Text style={[styles.title, { color: theme.colors.onSurface }]}>
          {i18n.t("navigation.library")}
        </Text>
      </View>

      <View style={[styles.segmentControl, { backgroundColor: theme.colors.surfaceVariant }]}>
        {TABS.map((tab) => {
          const active = activeTab === tab.key;
          return (
            <TouchableOpacity
              key={tab.key}
              style={[
                styles.segmentButton,
                active && styles.segmentButtonActive,
                active && { backgroundColor: theme.colors.surface },
              ]}
              onPress={() => setActiveTab(tab.key)}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
            >
              <Text
                style={[
                  styles.segmentLabel,
                  { color: active ? theme.colors.primary : theme.colors.onSurfaceVariant },
                ]}
              >
                {i18n.t(tab.label)}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <View style={styles.searchContainer}>
        <TextInput
          style={[
            styles.searchInput,
            {
              backgroundColor: theme.colors.surface,
              borderColor: theme.colors.outlineVariant,
              color: theme.colors.onSurface,
            },
          ]}
          placeholderTextColor={theme.colors.onSurfaceVariant}
          placeholder={i18n.t("library.searchPlaceholder")}
          value={searchQuery}
          onChangeText={setSearchQuery}
          onSubmitEditing={() => setDebouncedQuery(searchQuery.trim())}
          accessibilityLabel={i18n.t("library.searchPlaceholder")}
        />
      </View>

      {activeTab === "materials" && (
        <>
          <ScrollView horizontal style={styles.filterRow} showsHorizontalScrollIndicator={false}>
            {MATERIAL_FILTERS.map((filter) =>
              renderFilterChip(
                filter.key,
                i18n.t(filter.label),
                materialFilter === filter.key,
                () => setMaterialFilter(filter.key),
              ),
            )}
          </ScrollView>
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: 8,
              paddingHorizontal: 20,
              marginBottom: 12,
            }}
          >
            {renderFilterChip("saved-only", `⭐ ${i18n.t("library.tabSaved")}`, showSavedOnly, () =>
              setShowSavedOnly((saved) => !saved),
            )}
          </View>
        </>
      )}

      <View style={styles.listContent}>
        {activeTab === "sources"
          ? sources.items.map(renderSource)
          : materials.items.map(renderMaterial)}
        {showEmpty ? emptyState : null}
        {renderLoadMore(activeList.hasMore, () => void activeList.loadMore())}
      </View>

      {listError ? <ErrorState error={listError} onRetry={onRefresh} /> : null}

      <ConfirmDialog
        visible={deleteTarget !== null}
        title={
          deleteTarget?.type === "source"
            ? i18n.t("source.deleteConfirmTitle")
            : i18n.t("material.deleteTitle")
        }
        message={
          deleteTarget?.type === "source"
            ? i18n.t("source.deleteConfirmDesc")
            : i18n.t("material.deleteDesc")
        }
        confirmLabel={deleting ? i18n.t("common.loading") : i18n.t("common.delete")}
        cancelLabel={i18n.t("common.cancel")}
        onConfirm={confirmDelete}
        onCancel={() => {
          if (!deleting) setDeleteTarget(null);
        }}
        isDestructive
      />
    </ScrollView>
  );
}
