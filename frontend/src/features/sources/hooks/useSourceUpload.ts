import { createSource } from "@/api/endpoints/sources";
import { queryKeys } from "@/api/queryKeys";
import i18n from "@/i18n";
import { haptics } from "@/lib/haptics";
import { type PreparedFile, prepareImageForUpload } from "@/lib/imageUtils";
import { generateUuid } from "@/lib/uuid";
import { useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";

export type UploadPhase =
  | { kind: "idle" }
  | { kind: "preparing"; done: number; total: number }
  | { kind: "uploading"; percent: number };

export type UploadInput =
  | { type: "images"; uris: string[]; maxImageBytes?: number }
  | { type: "document"; file: PreparedFile };

export interface UploadOptions {
  title?: string;
  language?: "th" | "en";
}

/**
 * Open a freshly created source and drop the upload screens (import sheet,
 * camera and review) from the stack, so "back" from the source does not land
 * on a form that was already submitted.
 */
export function openCreatedSource(sourceId: string): void {
  if (router.canDismiss?.()) router.dismissAll();
  router.push(`/source/${sourceId}`);
}

function requestSignature(input: UploadInput, options: UploadOptions): string {
  const files = input.type === "images" ? input.uris : [input.file.uri];
  return JSON.stringify([files, options.title ?? "", options.language ?? ""]);
}

/**
 * Prepares and uploads a new source.
 *
 * - Images are converted one at a time (not all at once) to keep memory low on
 *   phones and to report "preparing 3 of 8" progress.
 * - The idempotency key is reused while the same request is retried, so a
 *   retry after a dropped connection cannot create a duplicate source.
 * - The upload is aborted when the screen unmounts.
 */
export function useSourceUpload() {
  const queryClient = useQueryClient();
  const [phase, setPhase] = useState<UploadPhase>({ kind: "idle" });
  const [error, setError] = useState<unknown>(null);
  const attempt = useRef<{ signature: string; key: string } | null>(null);
  const controller = useRef<AbortController | null>(null);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      controller.current?.abort();
    };
  }, []);

  const busy = phase.kind !== "idle";

  const upload = useCallback(
    async (input: UploadInput, options: UploadOptions = {}): Promise<boolean> => {
      if (controller.current) return false;
      const signature = requestSignature(input, options);
      if (attempt.current?.signature !== signature) {
        attempt.current = { signature, key: generateUuid() };
      }
      const idempotencyKey = attempt.current.key;
      const abort = new AbortController();
      controller.current = abort;
      setError(null);
      haptics.medium();

      try {
        let files: PreparedFile[];
        if (input.type === "images") {
          files = [];
          setPhase({ kind: "preparing", done: 0, total: input.uris.length });
          for (const uri of input.uris) {
            if (abort.signal.aborted) return false;
            try {
              files.push(await prepareImageForUpload(uri, input.maxImageBytes));
            } catch {
              throw new Error(i18n.t("upload.prepareFailed"));
            }
            if (mounted.current) {
              setPhase({ kind: "preparing", done: files.length, total: input.uris.length });
            }
          }
        } else {
          files = [input.file];
        }

        if (abort.signal.aborted) return false;
        setPhase({ kind: "uploading", percent: 0 });
        const result = await createSource({
          files,
          title: options.title?.trim() || undefined,
          language: options.language,
          idempotencyKey,
          signal: abort.signal,
          onUploadProgress: ({ loaded, total }) => {
            if (!total || !mounted.current) return;
            setPhase({
              kind: "uploading",
              percent: Math.min(100, Math.round((loaded / total) * 100)),
            });
          },
        });

        attempt.current = null;
        haptics.success();
        void queryClient.invalidateQueries({ queryKey: queryKeys.home });
        void queryClient.invalidateQueries({ queryKey: queryKeys.sources() });
        queryClient.setQueryData(queryKeys.source(result.source.id), result.source);
        if (mounted.current) setPhase({ kind: "idle" });
        openCreatedSource(result.source.id);
        return true;
      } catch (err) {
        if (abort.signal.aborted || !mounted.current) return false;
        setError(err);
        setPhase({ kind: "idle" });
        haptics.error();
        return false;
      } finally {
        if (controller.current === abort) controller.current = null;
      }
    },
    [queryClient],
  );

  const cancel = useCallback(() => {
    controller.current?.abort();
    controller.current = null;
    setPhase({ kind: "idle" });
  }, []);

  const clearError = useCallback(() => setError(null), []);

  return { upload, cancel, phase, busy, error, clearError };
}

/** Human readable label for the current upload phase. */
export function uploadPhaseLabel(phase: UploadPhase): string {
  switch (phase.kind) {
    case "preparing":
      return i18n.t("upload.preparing", { done: phase.done, total: phase.total });
    case "uploading":
      return i18n.t("upload.uploading", { percent: phase.percent });
    default:
      return "";
  }
}

/** Overall progress (0..1) across both phases; preparing images takes the first 30%. */
export function uploadPhaseProgress(phase: UploadPhase): number {
  switch (phase.kind) {
    case "preparing":
      return phase.total > 0 ? (phase.done / phase.total) * 0.3 : 0;
    case "uploading":
      return 0.3 + (phase.percent / 100) * 0.7;
    default:
      return 0;
  }
}
