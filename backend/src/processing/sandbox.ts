import { mkdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { AppError } from "../lib/errors.ts";

let sandboxCounter = 0;

/**
 * Runs `task` with a private scratch directory that is always removed afterwards, bounded by
 * `timeoutMs`. The task receives an AbortSignal that fires on timeout (or when the optional
 * parent `signal` aborts); long-running tasks should check it so they stop instead of running
 * on in the background. Child processes should also enforce their own timeouts.
 */
export async function runInSandbox<T>(
  jobId: string,
  timeoutMs: number,
  task: (tempDir: string, signal: AbortSignal) => Promise<T>,
  signal?: AbortSignal,
): Promise<T> {
  // A unique directory per call, so overlapping runs for the same job never share files.
  const safeId = jobId.replace(/[^\w-]/g, "_");
  const tempDir = join(
    tmpdir(),
    "notespark-sandbox",
    `${safeId}-${process.pid}-${++sandboxCounter}`,
  );
  await mkdir(tempDir, { recursive: true });

  const controller = new AbortController();
  const taskSignal = signal ? AbortSignal.any([signal, controller.signal]) : controller.signal;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeoutPromise = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      controller.abort();
      reject(new AppError("AI_TIMEOUT", { message: "Document processing timed out" }));
    }, timeoutMs);
  });

  try {
    return await Promise.race([task(tempDir, taskSignal), timeoutPromise]);
  } catch (err: any) {
    if (err instanceof AppError) throw err;
    if (signal?.aborted) throw err;
    throw new AppError("EXTRACTION_FAILED", {
      message: `Document processing failed: ${err?.message ?? String(err)}`,
    });
  } finally {
    clearTimeout(timer);
    controller.abort();
    await rm(tempDir, { recursive: true, force: true }).catch(() => {});
  }
}
