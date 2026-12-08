import { getJob } from "@/api/endpoints/jobs";
import { queryKeys } from "@/api/queryKeys";
import type { Job, JobStatus } from "@/api/types";
import { useIsOnline } from "@/lib/network";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef } from "react";

/** Contract Section 7: poll quickly at first, then back off. */
export const JOB_POLL_INTERVAL_MS = 1500;
export const JOB_POLL_INTERVAL_SLOW_MS = 4000;
/** After this many milliseconds the slower interval is used. */
export const JOB_POLL_SLOW_AFTER_MS = 30_000;

const TERMINAL_STATUSES: ReadonlySet<JobStatus> = new Set(["succeeded", "failed", "canceled"]);

export function isTerminalJobStatus(status: JobStatus | undefined): boolean {
  return status !== undefined && TERMINAL_STATUSES.has(status);
}

/**
 * Refetch interval for a job poll.
 *
 * - no data yet             -> poll fast (1.5 s)
 * - terminal job status     -> stop polling (false)
 * - running longer than 30s -> slow down (4 s)
 */
export function getJobRefetchInterval(
  data: Pick<Job, "status"> | undefined,
  elapsedMs: number,
): number | false {
  if (!data) return JOB_POLL_INTERVAL_MS;
  if (isTerminalJobStatus(data.status)) return false;
  return elapsedMs > JOB_POLL_SLOW_AFTER_MS ? JOB_POLL_INTERVAL_SLOW_MS : JOB_POLL_INTERVAL_MS;
}

/** Polls a background job until it reaches a terminal status. */
export function useJob(jobId: string | null | undefined) {
  const queryClient = useQueryClient();
  const isOnline = useIsOnline();
  // Reset during render (not in an effect) so the very first poll of a new job
  // already measures its elapsed time from the right start.
  const pollStart = useRef<{ jobId: string | null | undefined; startedAt: number }>({
    jobId,
    startedAt: Date.now(),
  });
  if (pollStart.current.jobId !== jobId) {
    pollStart.current = { jobId, startedAt: Date.now() };
  }

  const query = useQuery<Job>({
    queryKey: jobId ? queryKeys.job(jobId) : ["job", "null"],
    queryFn: () => getJob(jobId as string),
    enabled: Boolean(jobId && isOnline),
    refetchInterval: (queryState) =>
      getJobRefetchInterval(queryState.state.data, Date.now() - pollStart.current.startedAt),
  });

  const job = query.data;
  const status = job?.status;
  const resultSourceId = job?.result?.sourceId;
  const resultMaterialId = job?.result?.materialId;

  // Refresh the screens that depend on the job's outcome once it settles.
  useEffect(() => {
    if (!isTerminalJobStatus(status)) return;
    queryClient.invalidateQueries({ queryKey: queryKeys.home });
    if (status !== "succeeded") return;
    queryClient.invalidateQueries({ queryKey: queryKeys.sources() });
    queryClient.invalidateQueries({ queryKey: queryKeys.materials() });
    if (resultSourceId) {
      queryClient.invalidateQueries({ queryKey: queryKeys.source(resultSourceId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.sourceText(resultSourceId) });
    }
    if (resultMaterialId) {
      queryClient.invalidateQueries({ queryKey: queryKeys.material(resultMaterialId) });
    }
  }, [status, resultSourceId, resultMaterialId, queryClient]);

  return {
    job,
    isLoading: query.isLoading,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
    isTerminal: isTerminalJobStatus(status),
  };
}
