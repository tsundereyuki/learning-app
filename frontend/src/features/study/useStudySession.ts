import { getMaterial } from "@/api/endpoints/materials";
import { createStudySession } from "@/api/endpoints/study";
import type { Material } from "@/api/types";
import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Loads a material and opens a study session for it.
 *
 * The session is only created after the material loaded, a failure stops
 * there (no automatic retry loop) and `reload` starts the sequence again.
 * Results of a superseded load (new material id, unmount) are ignored.
 */
export function useStudySession(materialId: string, mode: "flashcards" | "quiz") {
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
    void load();
    return () => {
      // Invalidate the in-flight load when the screen unmounts or the id changes.
      requestRef.current += 1;
    };
  }, [load]);

  return { material, sessionId, loading, error, reload: load };
}
