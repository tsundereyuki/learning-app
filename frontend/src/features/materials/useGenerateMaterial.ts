import { type CreateMaterialParams, createMaterial } from "@/api/endpoints/materials";
import { localizeErrorBody } from "@/api/errors";
import type { MaterialType } from "@/api/types";
import { useJob } from "@/features/sources/useJob";
import { haptics } from "@/lib/haptics";
import { generateUuid } from "@/lib/uuid";
import { router } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";

export type GeneratePhase = "idle" | "submitting" | "running" | "failed";

/**
 * Starts a material generation job and follows it until it finishes.
 *
 * Each attempt uses a fresh Idempotency-Key. On success the material screen
 * replaces the generate sheet; on failure the phase becomes "failed" and the
 * caller can retry or go back to the options.
 */
export function useGenerateMaterial(sourceId: string) {
  const [phase, setPhase] = useState<GeneratePhase>("idle");
  const [jobId, setJobId] = useState<string | null>(null);
  const [error, setError] = useState<unknown>(null);
  const lastRequestRef = useRef<Omit<CreateMaterialParams, "idempotencyKey"> | null>(null);
  const inFlightRef = useRef(false);

  const { job, isError: isPollError, error: pollError, refetch } = useJob(jobId);

  const start = useCallback(
    async (type: MaterialType, options: CreateMaterialParams["options"]) => {
      if (inFlightRef.current) return;
      inFlightRef.current = true;
      haptics.medium();
      const request = { type, sourceId, options };
      lastRequestRef.current = request;
      setPhase("submitting");
      setError(null);
      setJobId(null);
      try {
        const res = await createMaterial({ ...request, idempotencyKey: generateUuid() });
        setJobId(res.job.id);
        setPhase("running");
      } catch (cause) {
        setError(cause);
        setPhase("failed");
        haptics.error();
      } finally {
        inFlightRef.current = false;
      }
    },
    [sourceId],
  );

  const retry = useCallback(() => {
    const last = lastRequestRef.current;
    if (last) void start(last.type, last.options);
  }, [start]);

  const reset = useCallback(() => {
    setPhase("idle");
    setJobId(null);
    setError(null);
  }, []);

  useEffect(() => {
    if (!job || job.id !== jobId) return;
    if (job.status === "succeeded") {
      const materialId = job.result?.materialId ?? job.materialId;
      if (materialId) {
        haptics.success();
        router.replace(`/material/${materialId}`);
      } else {
        setError("errors.GENERIC_FALLBACK");
        setPhase("failed");
      }
    } else if (job.status === "failed" || job.status === "canceled") {
      // Localized here: the raw server message is only used for an unmapped code.
      setError(new Error(localizeErrorBody(job.error)));
      setPhase("failed");
      haptics.error();
    }
  }, [job, jobId]);

  return {
    phase,
    job: job && job.id === jobId ? job : null,
    error,
    /** The status poll itself failed (network); the job may still be running. */
    pollError: phase === "running" && isPollError ? pollError : null,
    refetchJob: refetch,
    start,
    retry,
    reset,
  };
}
