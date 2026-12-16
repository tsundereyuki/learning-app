import { getMaterial } from "@/api/endpoints/materials";
import { createStudySession } from "@/api/endpoints/study";
import type { Material } from "@/api/types";
import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Loads a material and opens a study session for it.
 *
 * The session is only created after the material loaded, a failure stops
 * there (no automatic retry loop) and `reload` starts the sequence again,
 * which also opens a fresh session ("study again"). A new material id clears
 * the previous material and session so a stale one is never shown, and
 * results of a superseded load (new id, unmount) are ignored.
 */
export function useStudySession(materialId: string | undefined, mode: "flashcards" | "quiz") {
  const [material, setMaterial] = useState<Material | null>(null);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const requestRef = useRef(0);

  const load = useCallback(async () => {
    const requestId = ++requestRef.current;
    const isCurrent = () => requestId === requestRef.current;
    setLoading(true);
    setError(null);
    setSessionId(null);
    if (!materialId) {
      setError("errors.NOT_FOUND");
      setLoading(false);
      return;
    }
    try {
      const loaded = await getMaterial(materialId);
      if (!isCurrent()) return;
      setMaterial(loaded);
      const session = await createStudySession({ materialId, mode });
      if (!isCurrent()) return;
      setSessionId(session.id);
    } catch (cause) {
      if (isCurrent()) setError(cause);
    } finally {
      if (isCurrent()) setLoading(false);
    }
  }, [materialId, mode]);

  useEffect(() => {
    setMaterial(null);
    void load();
    return () => {
      // Invalidate the in-flight load when the screen unmounts or the id changes.
      requestRef.current += 1;
    };
  }, [load]);

  return { material, sessionId, loading, error, reload: load };
}
