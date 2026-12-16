import { and, asc, eq, lte } from "drizzle-orm";
import { env } from "../config/env.ts";
import { getDb, schema } from "../db/client.ts";
import { AppError, formatErrorBody } from "../lib/errors.ts";
import { logger } from "../lib/logger.ts";
import { type GenerateJobPayload, processGenerateJob } from "./handlers/generate.ts";
import { type SourceProcessingJobPayload, processSourceJob } from "./handlers/sourceProcessing.ts";

type Job = typeof schema.jobs.$inferSelect;
export type UpdateProgress = (stage: string, progress: number, detail?: unknown) => Promise<void>;

const LEASE_MS = 60_000;
const HEARTBEAT_MS = 20_000;
const STALE_CHECK_MS = 30_000;
/** How long stop() waits for in-flight jobs to hand themselves back before giving up. */
const SHUTDOWN_GRACE_MS = 15_000;
/** Retry delays grow 10s, 40s, 160s, ... capped at 10 minutes, with +/-20% jitter. */
const RETRY_BASE_MS = 10_000;
const RETRY_MAX_MS = 10 * 60_000;
/** Polling slows down to this interval while the database keeps failing. */
const MAX_ERROR_BACKOFF_MS = 30_000;
const GENERATE_JOB_TYPES = new Set(["generate_summary", "generate_flashcards", "generate_quiz"]);

/** Abort reasons, so the failure path can tell why a job stopped. */
const CANCELED = "canceled"; // the user canceled the job
const SHUTDOWN = "shutdown"; // this process is stopping
const LOST = "lost"; // another worker or the API took the job away (lease expired, canceled)

function getErrorContext(err: unknown): {
  error: string;
  errorName?: string;
  errorCode?: string;
} {
  if (err instanceof Error) {
    const candidate = err as Error & { code?: unknown };
    return {
      // Some database/network errors have an empty `message`. Keep a useful
      // fallback so operational logs never hide the reason for a worker failure.
      error: candidate.message || candidate.name || "Unknown error",
      ...(candidate.name ? { errorName: candidate.name } : {}),
      ...(typeof candidate.code === "string" ? { errorCode: candidate.code } : {}),
    };
  }

  return {
    error: typeof err === "string" ? err : "Unknown non-Error failure",
  };
}

/** Delay before retry number `attempt` (1-based). */
export function retryDelayMs(attempt: number): number {
  const base = Math.min(RETRY_MAX_MS, RETRY_BASE_MS * 4 ** Math.max(0, attempt - 1));
  return Math.round(base * (0.8 + Math.random() * 0.4));
}

function sourceIdOf(job: Job): string | undefined {
  if (job.type !== "source_processing") return undefined;
  const sourceId = (job.payload as Partial<SourceProcessingJobPayload> | null)?.sourceId;
  return typeof sourceId === "string" ? sourceId : undefined;
}

export class WorkerLoop {
  private isRunning = false;
  private workerId: string;
  private concurrency: number;
  private pollIntervalMs: number;
  private lastStaleCheck = 0;
  private consecutiveErrors = 0;
  private wake: (() => void) | null = null;
  private loopDone: Promise<void> | null = null;
  private abortControllers = new Map<string, AbortController>();
  private activeJobs = new Set<Promise<void>>();

  constructor(options?: { concurrency?: number; pollIntervalMs?: number }) {
    this.workerId = `worker-${process.pid}-${Math.random().toString(36).substring(2, 9)}`;
    this.concurrency = Math.max(1, options?.concurrency ?? env.WORKER_CONCURRENCY);
    this.pollIntervalMs = options?.pollIntervalMs ?? 1000;
  }

  public async start(): Promise<void> {
    if (this.isRunning) return;
    this.isRunning = true;
    logger.info("Starting background worker loop", {
      workerId: this.workerId,
      concurrency: this.concurrency,
    });

    // Recover jobs abandoned by a previous process before claiming new work.
    await this.recoverStaleJobs();
    this.lastStaleCheck = Date.now();

    this.loopDone = this.runLoop();
  }

  /**
   * Stops polling and aborts in-flight jobs; they are put back in the queue rather than
   * canceled. Resolves once the in-flight jobs have recorded their final state, or after a
   * grace period (their leases then expire and another start recovers them).
   */
  public async stop(): Promise<void> {
    if (!this.isRunning) return;
    this.isRunning = false;
    this.wake?.();
    for (const controller of this.abortControllers.values()) {
      controller.abort(SHUTDOWN);
    }

    let graceTimer: ReturnType<typeof setTimeout> | undefined;
    const grace = new Promise<"timeout">((resolve) => {
      graceTimer = setTimeout(() => resolve("timeout"), SHUTDOWN_GRACE_MS);
    });
    const outcome = await Promise.race([
      Promise.allSettled([...this.activeJobs, this.loopDone ?? Promise.resolve()]),
      grace,
    ]);
    clearTimeout(graceTimer);

    if (outcome === "timeout") {
      logger.warn("Worker stopped before all jobs finished; their leases will expire", {
        workerId: this.workerId,
        activeJobs: this.activeJobs.size,
      });
    }
    logger.info("Worker loop stopped", { workerId: this.workerId });
  }

  /** Aborts a job running in this process. Returns false if it is not running here. */
  public cancelJob(jobId: string): boolean {
    const controller = this.abortControllers.get(jobId);
    if (!controller) return false;
    controller.abort(CANCELED);
    return true;
  }

  private async runLoop(): Promise<void> {
    while (this.isRunning) {
      try {
        if (Date.now() - this.lastStaleCheck >= STALE_CHECK_MS) {
          await this.recoverStaleJobs();
          this.lastStaleCheck = Date.now();
        }

        const availableSlots = this.concurrency - this.activeJobs.size;
        if (availableSlots > 0) {
          for (const job of await this.claimJobs(availableSlots)) this.track(job);
        }
        this.consecutiveErrors = 0;
      } catch (err: unknown) {
        this.consecutiveErrors++;
        // Log the first failure and then every tenth, so an outage does not flood the logs.
        if (this.consecutiveErrors === 1 || this.consecutiveErrors % 10 === 0) {
          logger.error("Error in worker polling loop", {
            ...getErrorContext(err),
            consecutiveErrors: this.consecutiveErrors,
          });
        }
      }

      if (!this.isRunning) break;
      await this.idle(this.nextDelay());
    }
  }

  private nextDelay(): number {
    if (this.consecutiveErrors === 0) return this.pollIntervalMs;
    return Math.min(MAX_ERROR_BACKOFF_MS, this.pollIntervalMs * 2 ** this.consecutiveErrors);
  }

  /** Sleeps until the delay passes, a job slot frees up, or stop() is called. */
  private idle(ms: number): Promise<void> {
    return new Promise((resolve) => {
      const done = () => {
        clearTimeout(timer);
        if (this.wake === done) this.wake = null;
        resolve();
      };
      const timer = setTimeout(done, ms);
      this.wake = done;
    });
  }

  private track(job: Job): void {
    const run: Promise<void> = this.executeJob(job)
      .catch((err: unknown) => {
        logger.error("Failed to record worker job outcome", {
          jobId: job.id,
          ...getErrorContext(err),
        });
      })
      .finally(() => {
        this.activeJobs.delete(run);
        // A slot is free: claim the next job without waiting for the poll interval.
        this.wake?.();
      });
    this.activeJobs.add(run);
  }

  private async claimJobs(limit: number): Promise<Job[]> {
    const db = getDb();
    const now = new Date();
    const leaseExpiresAt = new Date(now.getTime() + LEASE_MS);

    return await db.transaction(async (tx) => {
      const candidates = await tx
        .select()
        .from(schema.jobs)
        .where(and(eq(schema.jobs.status, "queued"), lte(schema.jobs.runAfter, now)))
        .orderBy(asc(schema.jobs.runAfter), asc(schema.jobs.createdAt))
        .limit(limit)
        .for("update", { skipLocked: true });

      const claimed: Job[] = [];
      for (const job of candidates) {
        // The status guard keeps a job canceled in the meantime from being started.
        const [updated] = await tx
          .update(schema.jobs)
          .set({
            status: "running",
            lockedBy: this.workerId,
            leaseExpiresAt,
            heartbeatAt: now,
            startedAt: job.startedAt || now,
          })
          .where(and(eq(schema.jobs.id, job.id), eq(schema.jobs.status, "queued")))
          .returning();
        if (updated) claimed.push(updated);
      }
      return claimed;
    });
  }

  /** Matches the job only while this worker still owns it (not canceled or re-leased). */
  private ownedBy(jobId: string) {
    return and(
      eq(schema.jobs.id, jobId),
      eq(schema.jobs.status, "running"),
      eq(schema.jobs.lockedBy, this.workerId),
    );
  }

  private async executeJob(job: Job): Promise<void> {
    const db = getDb();
    const controller = new AbortController();
    this.abortControllers.set(job.id, controller);
    const startedAt = Date.now();

    let heartbeatBusy = false;
    const heartbeatTimer = setInterval(async () => {
      if (heartbeatBusy || controller.signal.aborted) return;
      heartbeatBusy = true;
      try {
        const now = new Date();
        const renewed = await db
          .update(schema.jobs)
          .set({ heartbeatAt: now, leaseExpiresAt: new Date(now.getTime() + LEASE_MS) })
          .where(this.ownedBy(job.id))
          .returning({ id: schema.jobs.id });
        if (renewed.length === 0) {
          // Canceled through the API or re-leased elsewhere: stop working on it.
          logger.warn("Worker lost ownership of job; aborting", { jobId: job.id });
          controller.abort(LOST);
        }
      } catch (err: unknown) {
        logger.warn("Worker heartbeat failed", { jobId: job.id, ...getErrorContext(err) });
      } finally {
        heartbeatBusy = false;
      }
    }, HEARTBEAT_MS);

    const updateProgress: UpdateProgress = async (stage, progress, detail) => {
      const clamped = Math.max(0, Math.min(99, Math.round(progress)));
      await db
        .update(schema.jobs)
        .set({ stage, progress: clamped, ...(detail === undefined ? {} : { detail }) })
        .where(this.ownedBy(job.id));
    };

    try {
      let result: unknown;
      if (job.type === "source_processing") {
        result = await processSourceJob(
          job.id,
          job.payload as SourceProcessingJobPayload,
          updateProgress,
          controller.signal,
        );
      } else if (GENERATE_JOB_TYPES.has(job.type)) {
        result = await processGenerateJob(
          job.payload as GenerateJobPayload,
          updateProgress,
          controller.signal,
        );
      } else {
        throw new AppError("INTERNAL_ERROR", {
          message: `Unknown job type: ${job.type}`,
          retryable: false,
        });
      }

      // The work is persisted by now. If the job was canceled or taken away meanwhile, the
      // ownership guard below leaves the row as the API or the other worker set it.
      await db
        .update(schema.jobs)
        .set({
          status: "succeeded",
          progress: 100,
          result,
          error: null,
          lockedBy: null,
          leaseExpiresAt: null,
          finishedAt: new Date(),
        })
        .where(this.ownedBy(job.id));
      logger.info("Job succeeded", {
        jobId: job.id,
        type: job.type,
        durationMs: Date.now() - startedAt,
      });
    } catch (err: unknown) {
      await this.recordFailure(job, err, controller.signal);
    } finally {
      clearInterval(heartbeatTimer);
      this.abortControllers.delete(job.id);
    }
  }

  private async recordFailure(job: Job, err: unknown, signal: AbortSignal): Promise<void> {
    const db = getDb();
    const reason = signal.aborted ? signal.reason : undefined;

    if (reason === SHUTDOWN) {
      // Interrupted by shutdown, not by the job itself: hand it back without spending an attempt.
      await db
        .update(schema.jobs)
        .set({ status: "queued", lockedBy: null, leaseExpiresAt: null, runAfter: new Date() })
        .where(this.ownedBy(job.id));
      logger.info("Job returned to the queue for shutdown", { jobId: job.id });
      return;
    }
    if (reason === LOST) {
      // Someone else now owns the job's state; record nothing.
      return;
    }

    const canceled = reason === CANCELED;
    const appErr =
      err instanceof AppError
        ? err
        : new AppError(
            err instanceof Error && (err.name === "AbortError" || err.name === "TimeoutError")
              ? "AI_TIMEOUT"
              : "INTERNAL_ERROR",
            { message: err instanceof Error ? err.message : String(err) },
          );

    const attempt = (job.attempt || 0) + 1;
    const errorBody = formatErrorBody(appErr.code, "th", appErr.details);
    const logContext = {
      jobId: job.id,
      type: job.type,
      attempt,
      maxAttempts: job.maxAttempts,
      code: appErr.code,
      error: appErr.message,
    };

    if (!canceled && appErr.retryable && attempt < job.maxAttempts) {
      const delay = retryDelayMs(attempt);
      await db
        .update(schema.jobs)
        .set({
          status: "queued",
          attempt,
          runAfter: new Date(Date.now() + delay),
          lockedBy: null,
          leaseExpiresAt: null,
          error: errorBody,
        })
        .where(this.ownedBy(job.id));
      logger.warn("Job failed; retry scheduled", { ...logContext, retryInMs: delay });
      return;
    }

    const finished = await db
      .update(schema.jobs)
      .set({
        status: canceled ? "canceled" : "failed",
        attempt,
        lockedBy: null,
        leaseExpiresAt: null,
        finishedAt: new Date(),
        error: errorBody,
      })
      .where(this.ownedBy(job.id))
      .returning({ id: schema.jobs.id });

    if (canceled) logger.info("Job canceled", logContext);
    else logger.error("Job failed", logContext);

    // Mirror a terminal source-processing failure onto the source, unless another worker now
    // owns the job. (A user cancel already set the job row to "canceled" itself.)
    const sourceId = sourceIdOf(job);
    if (sourceId && (finished.length > 0 || canceled)) {
      await this.markSourceFailed(sourceId, errorBody);
    }
  }

  private async markSourceFailed(sourceId: string, errorBody: unknown): Promise<void> {
    await getDb()
      .update(schema.sources)
      .set({ status: "failed", error: errorBody, updatedAt: new Date() })
      .where(eq(schema.sources.id, sourceId));
  }

  /**
   * Requeues running jobs whose lease expired (their worker died). Each recovery counts as an
   * attempt, so a job that keeps crashing its worker is failed instead of looping forever.
   */
  private async recoverStaleJobs(): Promise<void> {
    const db = getDb();
    let stale: Job[];
    try {
      stale = await db
        .select()
        .from(schema.jobs)
        .where(and(eq(schema.jobs.status, "running"), lte(schema.jobs.leaseExpiresAt, new Date())));
    } catch (err: unknown) {
      // Expected on first boot before migrations have created the tables.
      logger.warn("Failed to look up stale jobs", getErrorContext(err));
      return;
    }

    for (const job of stale) {
      // Only touch the row if it is still in the stale state we read.
      const stillStale = and(
        eq(schema.jobs.id, job.id),
        eq(schema.jobs.status, "running"),
        lte(schema.jobs.leaseExpiresAt, new Date()),
      );
      const attempt = (job.attempt || 0) + 1;
      try {
        if (attempt >= job.maxAttempts) {
          const errorBody = formatErrorBody("INTERNAL_ERROR", "th", {
            reason: "worker_lost",
          });
          const failed = await db
            .update(schema.jobs)
            .set({
              status: "failed",
              attempt,
              lockedBy: null,
              leaseExpiresAt: null,
              finishedAt: new Date(),
              error: errorBody,
            })
            .where(stillStale)
            .returning({ id: schema.jobs.id });
          const sourceId = sourceIdOf(job);
          if (failed.length > 0 && sourceId) await this.markSourceFailed(sourceId, errorBody);
          logger.error("Stale job exceeded its attempts and was failed", {
            jobId: job.id,
            type: job.type,
            attempt,
          });
        } else {
          await db
            .update(schema.jobs)
            .set({
              status: "queued",
              attempt,
              lockedBy: null,
              leaseExpiresAt: null,
              runAfter: new Date(),
            })
            .where(stillStale);
          logger.warn("Requeued stale job", { jobId: job.id, type: job.type, attempt });
        }
      } catch (err: unknown) {
        logger.warn("Failed to recover stale job", { jobId: job.id, ...getErrorContext(err) });
      }
    }
  }
}

export const worker = new WorkerLoop();
