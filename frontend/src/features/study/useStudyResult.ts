import { getMaterial } from "@/api/endpoints/materials";
import { type StudySessionAnswer, getStudySession } from "@/api/endpoints/study";
import type { Material, StudySession } from "@/api/types";
import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Loads a finished (or abandoned) study session with its answers and the
 * material it belongs to. The material is optional: a deleted material still
 * shows the score, just without question texts.
 */
export function useStudyResult(sessionId: string | undefined) {
  const [session, setSession] = useState<StudySession | null>(null);
  const [answers, setAnswers] = useState<StudySessionAnswer[]>([]);
  const [material, setMaterial] = useState<Material | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const requestRef = useRef(0);

  const load = useCallback(async () => {
    const requestId = ++requestRef.current;
    const isCurrent = () => requestId === requestRef.current;
    setLoading(true);
    setError(null);
    if (!sessionId) {
      setError("errors.NOT_FOUND");
      setLoading(false);
      return;
    }
    try {
      const detail = await getStudySession(sessionId);
      if (!isCurrent()) return;
      setSession(detail.session);
      setAnswers(detail.answers);
      if (detail.session.materialId) {
        try {
          const loaded = await getMaterial(detail.session.materialId);
          if (isCurrent()) setMaterial(loaded);
        } catch {
          if (isCurrent()) setMaterial(null);
        }
      }
    } catch (cause) {
      if (isCurrent()) setError(cause);
    } finally {
      if (isCurrent()) setLoading(false);
    }
  }, [sessionId]);

  useEffect(() => {
    setSession(null);
    setAnswers([]);
    setMaterial(null);
    void load();
    return () => {
      requestRef.current += 1;
    };
  }, [load]);

  return { session, answers, material, loading, error, reload: load };
}
