import { deleteMaterial, getMaterial, updateMaterial } from "@/api/endpoints/materials";
import { getSource } from "@/api/endpoints/sources";
import type { Material } from "@/api/types";
import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Loads one material plus the title of the source it was generated from, and
 * exposes the save / delete actions of the material screen.
 *
 * - A new id clears the previous material, so a stale one is never shown.
 * - Responses of a superseded request (new id, unmount) are ignored.
 * - The saved toggle is optimistic and rolls back when the request fails.
 */
export function useMaterial(id: string | undefined) {
  const [material, setMaterial] = useState<Material | null>(null);
  const [sourceTitle, setSourceTitle] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState<unknown>(null);
  const [actionError, setActionError] = useState<unknown>(null);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const requestRef = useRef(0);
  const savingRef = useRef(false);

  const load = useCallback(
    async (mode: "initial" | "refresh" = "initial") => {
      const requestId = ++requestRef.current;
      const isCurrent = () => requestId === requestRef.current;
      if (!id) {
        setLoading(false);
        setLoadError("errors.NOT_FOUND");
        return;
      }
      if (mode === "refresh") setRefreshing(true);
      else setLoading(true);
      setLoadError(null);
      try {
        const loaded = await getMaterial(id);
        if (!isCurrent()) return;
        setMaterial(loaded);
        if (loaded.sourceId) {
          getSource(loaded.sourceId)
            .then((source) => {
              if (isCurrent()) setSourceTitle(source.title);
            })
            // The source line is informational; a deleted source simply hides it.
            .catch(() => {});
        }
      } catch (cause) {
        if (isCurrent()) setLoadError(cause);
      } finally {
        if (isCurrent()) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    [id],
  );

  useEffect(() => {
    setMaterial(null);
    setSourceTitle(null);
    setActionError(null);
    void load("initial");
    return () => {
      requestRef.current += 1;
    };
  }, [load]);

  const refresh = useCallback(() => load("refresh"), [load]);
  const retry = useCallback(() => load("initial"), [load]);

  const toggleSaved = useCallback(async () => {
    if (!material || savingRef.current) return;
    savingRef.current = true;
    const previous = material;
    const nextSaved = !material.isSaved;
    setSaving(true);
    setActionError(null);
    setMaterial({ ...material, isSaved: nextSaved });
    try {
      const updated = await updateMaterial(material.id, { isSaved: nextSaved });
      setMaterial((current) => (current?.id === updated.id ? updated : current));
    } catch (cause) {
      setMaterial((current) => (current?.id === previous.id ? previous : current));
      setActionError(cause);
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  }, [material]);

  /** Deletes the material; resolves `true` on success so the caller can navigate away. */
  const remove = useCallback(async (): Promise<boolean> => {
    if (!material || deleting) return false;
    setDeleting(true);
    setActionError(null);
    try {
      await deleteMaterial(material.id);
      return true;
    } catch (cause) {
      setActionError(cause);
      return false;
    } finally {
      setDeleting(false);
    }
  }, [material, deleting]);

  return {
    material,
    sourceTitle,
    loading,
    refreshing,
    loadError,
    actionError,
    saving,
    deleting,
    refresh,
    retry,
    toggleSaved,
    remove,
    dismissActionError: () => setActionError(null),
  };
}
