import { getSources } from "@/api/endpoints/sources";
import type { Source } from "@/api/types";
import { useCallback, useEffect, useRef, useState } from "react";

const SOURCE_PAGE_SIZE = 50;

function isUsable(source: Source): boolean {
  return source.status === "ready" || source.status === "partial";
}

/** Documents that are processed far enough to be chatted about. */
export function useUsableSources() {
  const [sources, setSources] = useState<Source[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const mountedRef = useRef(true);
  const requestRef = useRef(0);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const load = useCallback(async () => {
    const requestId = ++requestRef.current;
    setLoading(true);
    try {
      const res = await getSources({ limit: SOURCE_PAGE_SIZE });
      if (!mountedRef.current || requestId !== requestRef.current) return;
      setSources((res.items ?? []).filter(isUsable));
      setError(null);
    } catch (err) {
      // General chat still works without the document list.
      if (mountedRef.current && requestId === requestRef.current) setError(err);
    } finally {
      if (mountedRef.current && requestId === requestRef.current) setLoading(false);
    }
  }, []);

  return { sources, loading, error, load };
}
