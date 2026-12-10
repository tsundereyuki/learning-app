import type { PaginatedResult } from "@/api/types";
import { type Dispatch, type SetStateAction, useCallback, useRef, useState } from "react";

/**
 * Cursor-paginated list state.
 *
 * Every request gets a sequence number; a response that arrives after a newer
 * request was started (a new search, filter or tab) is dropped, so a slow old
 * response can no longer overwrite the current list. `loadMore` is ignored
 * while another request for the same list is in flight.
 *
 * `loaded` turns true once the first page (or its error) has arrived, so a
 * screen can tell "still loading" apart from "really empty".
 */
export function usePagedList<T>(fetchPage: (cursor?: string) => Promise<PaginatedResult<T>>) {
  const [items, setItems] = useState<T[]>([]);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const cursorRef = useRef<string | undefined>(undefined);
  const requestRef = useRef(0);
  const inFlightRef = useRef(false);

  const load = useCallback(
    async (reset: boolean) => {
      if (!reset && (inFlightRef.current || !cursorRef.current)) return;
      const requestId = ++requestRef.current;
      inFlightRef.current = true;
      setLoading(true);
      setLoadingMore(!reset);
      try {
        const page = await fetchPage(reset ? undefined : cursorRef.current);
        if (requestId !== requestRef.current) return;
        setItems((prev) => (reset ? page.items : [...prev, ...page.items]));
        cursorRef.current = page.nextCursor ?? undefined;
        setHasMore(Boolean(page.nextCursor));
        setError(null);
      } catch (cause) {
        if (requestId === requestRef.current) setError(cause);
      } finally {
        if (requestId === requestRef.current) {
          inFlightRef.current = false;
          setLoading(false);
          setLoadingMore(false);
          setLoaded(true);
        }
      }
    },
    [fetchPage],
  );

  const refresh = useCallback(() => load(true), [load]);
  const loadMore = useCallback(() => load(false), [load]);

  return {
    items,
    setItems: setItems as Dispatch<SetStateAction<T[]>>,
    hasMore,
    loading,
    loadingMore,
    loaded,
    error,
    refresh,
    loadMore,
  };
}

export type PagedList<T> = ReturnType<typeof usePagedList<T>>;
