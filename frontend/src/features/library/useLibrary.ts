import { deleteMaterial, getMaterials, updateMaterial } from "@/api/endpoints/materials";
import { deleteSource, getSources } from "@/api/endpoints/sources";
import type { MaterialSummary, MaterialType, Source } from "@/api/types";
import { haptics } from "@/lib/haptics";
import { useFocusEffect } from "expo-router";
import { useCallback, useRef, useState } from "react";
import { useDebouncedValue } from "./useDebouncedValue";
import { usePagedList } from "./usePagedList";

export type LibraryTab = "sources" | "materials" | "saved";
export type MaterialFilter = "all" | MaterialType;
export type DeleteTarget = { type: "source" | "material"; id: string; title: string };

const PAGE_SIZE = 20;
const SEARCH_DEBOUNCE_MS = 300;
/** Sources that are still being processed are refreshed at this interval. */
const PROCESSING_POLL_MS = 4000;

/**
 * State and data for the Library screen: the three tabs (each with its own
 * paginated list so switching tabs never flashes another tab's items),
 * debounced search, material filters, polling of processing sources and the
 * save / delete actions.
 */
export function useLibrary() {
  const [activeTab, setActiveTab] = useState<LibraryTab>("sources");
  const [searchQuery, setSearchQuery] = useState("");
  const debouncedQuery = useDebouncedValue(searchQuery.trim(), SEARCH_DEBOUNCE_MS);
  const [materialFilter, setMaterialFilter] = useState<MaterialFilter>("all");
  const [savedOnly, setSavedOnly] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [actionError, setActionError] = useState<unknown>(null);
  const [deleteTarget, setDeleteTarget] = useState<DeleteTarget | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [savingIds, setSavingIds] = useState<ReadonlySet<string>>(new Set());
  const savingRef = useRef<Set<string>>(new Set());

  const q = debouncedQuery || undefined;

  const fetchSources = useCallback(
    (cursor?: string) => getSources({ q, limit: PAGE_SIZE, cursor }),
    [q],
  );
  const fetchMaterials = useCallback(
    (cursor?: string) =>
      getMaterials({
        type: materialFilter === "all" ? undefined : materialFilter,
        saved: savedOnly || undefined,
        q,
        limit: PAGE_SIZE,
        cursor,
      }),
    [materialFilter, savedOnly, q],
  );
  const fetchSaved = useCallback(
    (cursor?: string) => getMaterials({ saved: true, q, limit: PAGE_SIZE, cursor }),
    [q],
  );

  const sources = usePagedList<Source>(fetchSources);
  const materials = usePagedList<MaterialSummary>(fetchMaterials);
  const saved = usePagedList<MaterialSummary>(fetchSaved);
  const activeList =
    activeTab === "sources" ? sources : activeTab === "materials" ? materials : saved;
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

  // A failed action belongs to the list it happened in.
  const selectTab = useCallback((tab: LibraryTab) => {
    setActionError(null);
    setActiveTab(tab);
  }, []);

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

  const setMaterialItems = materials.setItems;
  const setSavedItems = saved.setItems;
  const setSourceItems = sources.setItems;

  const toggleSaved = useCallback(
    async (material: MaterialSummary) => {
      if (savingRef.current.has(material.id)) return;
      savingRef.current.add(material.id);
      setSavingIds(new Set(savingRef.current));
      setActionError(null);
      try {
        const updated = await updateMaterial(material.id, { isSaved: !material.isSaved });
        const apply = (prev: MaterialSummary[]) =>
          prev.map((m) => (m.id === material.id ? { ...m, isSaved: updated.isSaved } : m));
        setMaterialItems((prev) =>
          savedOnly && !updated.isSaved ? prev.filter((m) => m.id !== material.id) : apply(prev),
        );
        setSavedItems((prev) =>
          updated.isSaved ? apply(prev) : prev.filter((m) => m.id !== material.id),
        );
        haptics.light();
      } catch (cause) {
        setActionError(cause);
      } finally {
        savingRef.current.delete(material.id);
        setSavingIds(new Set(savingRef.current));
      }
    },
    [savedOnly, setMaterialItems, setSavedItems],
  );

  const confirmDelete = useCallback(async () => {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    setActionError(null);
    try {
      if (deleteTarget.type === "source") {
        await deleteSource(deleteTarget.id);
        setSourceItems((prev) => prev.filter((s) => s.id !== deleteTarget.id));
      } else {
        await deleteMaterial(deleteTarget.id);
        setMaterialItems((prev) => prev.filter((m) => m.id !== deleteTarget.id));
        setSavedItems((prev) => prev.filter((m) => m.id !== deleteTarget.id));
      }
      haptics.success();
    } catch (cause) {
      setActionError(cause);
    } finally {
      setDeleting(false);
      setDeleteTarget(null);
    }
  }, [deleteTarget, deleting, setSourceItems, setMaterialItems, setSavedItems]);

  const cancelDelete = useCallback(() => {
    if (!deleting) setDeleteTarget(null);
  }, [deleting]);

  const clearFilters = useCallback(() => {
    setSearchQuery("");
    setMaterialFilter("all");
    setSavedOnly(false);
  }, []);

  const hasFilters =
    debouncedQuery.length > 0 ||
    (activeTab === "materials" && (materialFilter !== "all" || savedOnly));

  return {
    activeTab,
    selectTab,
    searchQuery,
    setSearchQuery,
    materialFilter,
    setMaterialFilter,
    savedOnly,
    setSavedOnly,
    hasFilters,
    clearFilters,
    sources,
    materials,
    saved,
    activeList,
    refreshing,
    onRefresh,
    actionError,
    savingIds,
    toggleSaved,
    deleteTarget,
    setDeleteTarget,
    deleting,
    confirmDelete,
    cancelDelete,
  };
}
