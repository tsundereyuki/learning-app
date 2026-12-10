import { getHome } from "@/api/endpoints/home";
import type { HomeResponse } from "@/api/types";
import { haptics } from "@/lib/haptics";
import { useFocusEffect } from "expo-router";
import { useCallback, useRef, useState } from "react";

/** Active jobs on the home screen are refreshed at this interval. */
const ACTIVE_JOB_POLL_MS = 4000;

/**
 * Home dashboard data. Reloads on focus, polls while jobs are running and
 * ignores responses that arrive after a newer request (focus, poll and
 * pull-to-refresh can overlap).
 */
export function useHomeData() {
  const [data, setData] = useState<HomeResponse | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const requestRef = useRef(0);

  const load = useCallback(async () => {
    const requestId = ++requestRef.current;
    try {
      const home = await getHome();
      if (requestId !== requestRef.current) return;
      setData(home);
      setError(null);
    } catch (cause) {
      if (requestId === requestRef.current) setError(cause);
    } finally {
      if (requestId === requestRef.current) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  // Only poll while there is job progress to show; new jobs are always started
  // from another screen, so the focus refresh above picks them up.
  const hasActiveJobs = (data?.activeJobs.length ?? 0) > 0;
  useFocusEffect(
    useCallback(() => {
      if (!hasActiveJobs) return;
      const timer = setInterval(() => void load(), ACTIVE_JOB_POLL_MS);
      return () => clearInterval(timer);
    }, [hasActiveJobs, load]),
  );

  const refresh = useCallback(() => {
    haptics.light();
    setRefreshing(true);
    void load();
  }, [load]);

  const retry = useCallback(() => {
    setLoading(true);
    void load();
  }, [load]);

  return { data, error, loading, refreshing, refresh, retry };
}
