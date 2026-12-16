import { AppError } from "../../lib/errors.ts";
import { logger } from "../../lib/logger.ts";
import type { GenerationProvider, GenerationRequest, GenerationResult } from "./types.ts";

/** Primary failures that justify trying the backup. Bad output or a safety block do not. */
const FALLBACK_CODES = new Set(["AI_PROVIDER_UNAVAILABLE", "AI_TIMEOUT", "AI_NOT_CONFIGURED"]);

const canceled = () => new AppError("AI_TIMEOUT", { message: "Generation was canceled" });

/**
 * Tries the primary provider under its own deadline and falls back to the backup when the
 * primary is unavailable, slow, or unconfigured. Caller cancellation is never retried. If the
 * backup is not configured, the primary's (more informative) error is reported instead.
 */
export class FallbackGenerationProvider implements GenerationProvider {
  constructor(
    private primary: GenerationProvider,
    private fallback: GenerationProvider,
    private primaryTimeoutMs: number,
  ) {}

  async generateJson<T = unknown>(
    req: GenerationRequest,
    opts: { signal: AbortSignal },
  ): Promise<GenerationResult<T>> {
    if (opts.signal.aborted) throw canceled();

    let primaryError: AppError;
    try {
      return await this.runPrimary<T>(req, opts.signal);
    } catch (error) {
      if (opts.signal.aborted) throw canceled();
      if (!(error instanceof AppError) || !FALLBACK_CODES.has(error.code)) throw error;
      primaryError = error;
    }

    logger.warn("Primary generation provider failed; using fallback", {
      code: primaryError.code,
      error: primaryError.message,
      schemaName: req.schemaName,
    });

    try {
      return await this.fallback.generateJson<T>(req, opts);
    } catch (error) {
      if (opts.signal.aborted) throw canceled();
      if (error instanceof AppError && error.code === "AI_NOT_CONFIGURED") throw primaryError;
      throw error;
    }
  }

  /**
   * Races the primary against its deadline. The deadline aborts the primary's signal and also
   * rejects directly, so an SDK that ignores abort cannot hold the request open.
   */
  private async runPrimary<T>(
    req: GenerationRequest,
    callerSignal: AbortSignal,
  ): Promise<GenerationResult<T>> {
    const controller = new AbortController();
    const signal = AbortSignal.any([callerSignal, controller.signal]);
    let timer: ReturnType<typeof setTimeout> | undefined;
    let onAbort: () => void = () => {};

    const deadline = new Promise<never>((_resolve, reject) => {
      onAbort = () =>
        reject(
          new AppError("AI_TIMEOUT", { message: "Primary generation timed out or was canceled" }),
        );
      signal.addEventListener("abort", onAbort, { once: true });
      timer = setTimeout(() => controller.abort(), this.primaryTimeoutMs);
      if (signal.aborted) onAbort();
    });

    try {
      return await Promise.race([this.primary.generateJson<T>(req, { signal }), deadline]);
    } finally {
      clearTimeout(timer);
      signal.removeEventListener("abort", onAbort);
      // Stop any primary work still in flight once we stop waiting for it.
      controller.abort();
    }
  }
}
