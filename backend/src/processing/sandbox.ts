import { mkdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { AppError } from "../lib/errors.ts";

/**
 * Runs `task` with a private scratch directory that is always removed afterwards, bounded by
 * `timeoutMs`. Note: this is isolation of temp files only; a timed-out task is not killed, its
 * result is just abandoned (child processes it spawns should enforce their own timeouts).
 */
export async function runInSandbox<T>(
  jobId: string,
  timeoutMs: number,
  task: (tempDir: string) => Promise<T>,
): Promise<T> {
  const tempDir = join(tmpdir(), "thaistudy-sandbox", jobId);
  await mkdir(tempDir, { recursive: true });

  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeoutPromise = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      reject(new AppError("AI_TIMEOUT", { message: "Sandbox execution timed out" }));
    }, timeoutMs);
  });

  try {
    return await Promise.race([task(tempDir), timeoutPromise]);
  } catch (err: any) {
    if (err instanceof AppError) {
      throw err;
    }
    throw new AppError("EXTRACTION_FAILED", {
      message: `Sandbox execution failed: ${err.message}`,
    });
  } finally {
    clearTimeout(timer);
    await rm(tempDir, { recursive: true, force: true }).catch(() => {});
  }
}
