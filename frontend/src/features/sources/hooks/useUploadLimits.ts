import { getMeta } from "@/api/endpoints/meta";
import type { MetaResponse } from "@/api/types";
import { useQuery } from "@tanstack/react-query";

/** Defaults used until `/meta` answers (or when it cannot be reached). */
export const DEFAULT_UPLOAD_LIMITS = {
  maxImagesPerSource: 10,
  maxImageBytes: 10 * 1024 * 1024,
  maxDocumentBytes: 25 * 1024 * 1024,
} as const;

export const META_QUERY_KEY = ["meta"] as const;

/** Server metadata (limits, AI modes). Cached for the session; failures are not fatal. */
export function useMeta() {
  return useQuery<MetaResponse>({
    queryKey: META_QUERY_KEY,
    queryFn: getMeta,
    staleTime: 10 * 60 * 1000,
    retry: 1,
  });
}

export interface UploadLimits {
  maxImages: number;
  maxImageBytes: number;
  maxDocumentBytes: number;
}

/** Upload limits from `/meta`, falling back to the contract defaults. */
export function useUploadLimits(): UploadLimits {
  const { data } = useMeta();
  const limits = data?.limits;
  return {
    maxImages: positive(limits?.maxImagesPerSource) ?? DEFAULT_UPLOAD_LIMITS.maxImagesPerSource,
    maxImageBytes: positive(limits?.maxImageBytes) ?? DEFAULT_UPLOAD_LIMITS.maxImageBytes,
    maxDocumentBytes: positive(limits?.maxDocumentBytes) ?? DEFAULT_UPLOAD_LIMITS.maxDocumentBytes,
  };
}

function positive(value: number | undefined): number | undefined {
  return typeof value === "number" && value > 0 ? value : undefined;
}

/** Whole megabytes for display, never below 1. */
export function bytesToMb(bytes: number): number {
  return Math.max(1, Math.round(bytes / 1024 / 1024));
}
