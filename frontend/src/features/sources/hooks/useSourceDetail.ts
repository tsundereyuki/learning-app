import { deleteSource, getSource, retrySource } from "@/api/endpoints/sources";
import { queryKeys } from "@/api/queryKeys";
import type { Source } from "@/api/types";
import { haptics } from "@/lib/haptics";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useState } from "react";
import { isSourceProcessing } from "../sourceDisplay";
import { isTerminalJobStatus, useJob } from "../useJob";

/**
 * While a source is processing its job is polled for live progress. The source
 * itself is also re-read on a slow timer, so the screen still settles when the
 * job id is missing, the job poll is offline, or the job finished between two
 * polls (previously the screen could stay on "processing" forever).
 */
export const SOURCE_POLL_WITH_JOB_MS = 10_000;
export const SOURCE_POLL_WITHOUT_JOB_MS = 3_000;

export function useSourceDetail(id: string | undefined, enabled: boolean) {
  const queryClient = useQueryClient();

  const query = useQuery<Source>({
    queryKey: queryKeys.source(id ?? ""),
    queryFn: () => getSource(id as string),
    enabled: Boolean(id) && enabled,
    refetchInterval: (state) => {
      const current = state.state.data;
      if (!current || !isSourceProcessing(current.status)) return false;
      return current.jobId ? SOURCE_POLL_WITH_JOB_MS : SOURCE_POLL_WITHOUT_JOB_MS;
    },
  });

  const source = query.data;
  const processing = isSourceProcessing(source?.status);
  // Only poll the job while the source is still being processed.
  const { job } = useJob(processing ? source?.jobId : null);

  const jobSettled = processing && job?.id === source?.jobId && isTerminalJobStatus(job?.status);
  const { refetch } = query;
  useEffect(() => {
    if (jobSettled) void refetch();
  }, [jobSettled, refetch]);

  const [retrying, setRetrying] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [actionError, setActionError] = useState<unknown>(null);

  const retry = useCallback(async () => {
    if (!source || retrying) return;
    haptics.medium();
    setRetrying(true);
    setActionError(null);
    try {
      const result = await retrySource(source.id);
      // The retry answer carries the new job: track it right away.
      queryClient.setQueryData<Source>(queryKeys.source(source.id), {
        ...result.source,
        jobId: result.job.id ?? result.source.jobId,
      });
      void queryClient.invalidateQueries({ queryKey: queryKeys.home });
    } catch (err) {
      setActionError(err);
      haptics.error();
    } finally {
      setRetrying(false);
    }
  }, [source, retrying, queryClient]);

  const remove = useCallback(
    async (keepMaterials: boolean): Promise<boolean> => {
      if (!source || deleting) return false;
      setDeleting(true);
      setActionError(null);
      try {
        await deleteSource(source.id, keepMaterials);
        haptics.success();
        queryClient.removeQueries({ queryKey: queryKeys.sourceText(source.id) });
        void queryClient.invalidateQueries({ queryKey: queryKeys.sources() });
        void queryClient.invalidateQueries({ queryKey: queryKeys.materials() });
        void queryClient.invalidateQueries({ queryKey: queryKeys.home });
        return true;
      } catch (err) {
        setActionError(err);
        haptics.error();
        return false;
      } finally {
        setDeleting(false);
      }
    },
    [source, deleting, queryClient],
  );

  return {
    source,
    job: processing && job?.id === source?.jobId ? job : undefined,
    processing,
    isPending: query.isPending,
    loadError: query.error,
    isRefetching: query.isRefetching,
    refetch,
    retry,
    retrying,
    remove,
    deleting,
    actionError,
    clearActionError: () => setActionError(null),
  };
}
