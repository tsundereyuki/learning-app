import { apiClient } from "@/api/client";
import { retryJob } from "@/api/endpoints/jobs";
import { getStudySessions } from "@/api/endpoints/study";
import type { Job, StudySession } from "@/api/types";
import { usePagedList } from "@/features/library/usePagedList";
import { haptics } from "@/lib/haptics";
import { useFocusEffect } from "expo-router";
import { useCallback, useRef, useState } from "react";

const PAGE_SIZE = 20;
/** Failed jobs older than this are no longer worth surfacing. */
const FAILED_JOB_WINDOW_MS = 7 * 24 * 60 * 60 * 1000;
const MAX_FAILED_JOBS = 5;
/** Running jobs are refreshed at this interval while the screen is focused. */
const JOB_POLL_MS = 5000;

/** Running / queued jobs plus recently failed ones, newest first. */
export function selectVisibleJobs(jobs: Job[], now = Date.now()): Job[] {
  const active = jobs.filter((job) => job.status === "queued" || job.status === "running");
  const failed = jobs
    .filter(
      (job) =>
        job.status === "failed" && now - new Date(job.createdAt).getTime() < FAILED_JOB_WINDOW_MS,
    )
    .slice(0, MAX_FAILED_JOBS);
  return [...active, ...failed];
}

async function fetchJobs(): Promise<Job[]> {
  // GET /jobs without `active` returns every job of the user, newest first;
  // the home endpoint only reports queued / running jobs, so failed ones
  // would never show up here.
  const response = await apiClient.get<{ items: Job[] }>("/jobs");
  return response.data.items;
}

export function useHistory() {
  const fetchSessions = useCallback(
    (cursor?: string) => getStudySessions({ limit: PAGE_SIZE, cursor }),
    [],
  );
  const sessions = usePagedList<StudySession>(fetchSessions);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [jobsError, setJobsError] = useState<unknown>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [retryingIds, setRetryingIds] = useState<ReadonlySet<string>>(new Set());
  const jobsRequestRef = useRef(0);

  const loadJobs = useCallback(async () => {
    const requestId = ++jobsRequestRef.current;
    try {
      const items = await fetchJobs();
      if (requestId !== jobsRequestRef.current) return;
      setJobs(selectVisibleJobs(items));
      setJobsError(null);
    } catch (cause) {
      if (requestId === jobsRequestRef.current) setJobsError(cause);
    }
  }, []);

  const refreshSessions = sessions.refresh;
  const reload = useCallback(
    () => Promise.all([refreshSessions(), loadJobs()]),
    [refreshSessions, loadJobs],
  );

  useFocusEffect(
    useCallback(() => {
      void reload();
    }, [reload]),
  );

  const hasRunningJobs = jobs.some((job) => job.status === "queued" || job.status === "running");
  useFocusEffect(
    useCallback(() => {
      if (!hasRunningJobs) return;
      const timer = setInterval(() => void loadJobs(), JOB_POLL_MS);
      return () => clearInterval(timer);
    }, [hasRunningJobs, loadJobs]),
  );

  const onRefresh = useCallback(async () => {
    haptics.light();
    setRefreshing(true);
    try {
      await reload();
    } finally {
      setRefreshing(false);
    }
  }, [reload]);

  const retry = useCallback(
    async (job: Job) => {
      if (retryingIds.has(job.id)) return;
      setRetryingIds((prev) => new Set(prev).add(job.id));
      try {
        const updated = await retryJob(job.id);
        setJobs((prev) => prev.map((j) => (j.id === job.id ? updated : j)));
        setJobsError(null);
        haptics.success();
      } catch (cause) {
        setJobsError(cause);
      } finally {
        setRetryingIds((prev) => {
          const next = new Set(prev);
          next.delete(job.id);
          return next;
        });
      }
    },
    [retryingIds],
  );

  return {
    sessions,
    jobs,
    jobsError,
    refreshing,
    onRefresh,
    reload,
    retry,
    retryingIds,
  };
}
