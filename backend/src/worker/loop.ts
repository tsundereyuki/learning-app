import { and, eq, lte, sql } from "drizzle-orm";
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
const GENERATE_JOB_TYPES = new Set(["generate_summary", "generate_flashcards", "generate_quiz"]);

/** Abort reasons, so the failure path can tell a user cancel from a server shutdown. */
const CANCELED = "canceled";
const SHUTDOWN = "shutdown";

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

export class WorkerLoop {
  private isRunning = false;
  private workerId: string;
  private concurrency: number;
  private pollIntervalMs: number;
  private lastStaleCheck = 0;
  private abortControllers = new Map<string, AbortController>();
  private activeJobs = new Set<Promise<void>>();

  constructor(options?: { concurrency?: number; pollIntervalMs?: number }) {
    this.workerId = `worker-${Math.random().toString(36).substring(2, 9)}`;
    this.concurrency = options?.concurrency ?? env.WORKER_CONCURRENCY;
    this.pollIntervalMs = options?.pollIntervalMs ?? 1000;
  }

  public async start(): Promise<void> {
    if (this.isRunning) return;
    this.isRunning = true;
    logger.info("Starting background worker loop", {
      workerId: this.workerId,
      concurrency: this.concurrency,
    });

    // Requeue jobs abandoned by a previous process before claiming new work.
    await this.requeueStaleJobs();
    this.lastStaleCheck = Date.now();

    void this.runLoop();
  }

  /**
   * Stops polling and aborts in-flight jobs; they are put back in the queue rather than
   * canceled. Resolves once the in-flight jobs have recorded their final state.
   */
  public async stop(): Promise<void> {
    this.isRunning = false;
    for (const controller of this.abortControllers.values()) {
      controller.abort(SHUTDOWN);
    }
    logger.info("Worker loop stopped", { workerId: this.workerId });
    await Promise.allSettled(this.activeJobs);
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
          await this.requeueStaleJobs();
          this.lastStaleCheck = Date.now();
        }

        const availableSlots = this.concurrency - this.activeJobs.size;
        if (availableSlots > 0) {
          for (const job of await this.claimJobs(availableSlots)) {
            const run: Promise<void> = this.executeJob(job)
              .catch((err: unknown) => {
                logger.error("Failed to record worker job outcome", {
                  jobId: job.id,
                  ...getErrorContext(err),
                });
              })
              .finally(() => this.activeJobs.delete(run));
            this.activeJobs.add(run);
          }
        }
      } catch (err: unknown) {
        logger.error("Error in worker polling loop", getErrorContext(err));
      }

      await Bun.sleep(this.pollIntervalMs);
    }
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
        .limit(limit)
        .for("update", { skipLocked: true });

      const claimed: Job[] = [];
      for (const job of candidates) {
        const [updated] = await tx
          .update(schema.jobs)
          .set({
            status: "running",
            lockedBy: this.workerId,
            leaseExpiresAt,
            heartbeatAt: now,
            startedAt: job.startedAt || now,
          })
          .where(eq(schema.jobs.id, job.id))
          .returning();
        claimed.push(updated);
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

    const heartbeatTimer = setInterval(async () => {
      try {
        const now = new Date();
        await db
          .update(schema.jobs)
          .set({ heartbeatAt: now, leaseExpiresAt: new Date(now.getTime() + LEASE_MS) })
          .where(this.ownedBy(job.id));
      } catch (err: unknown) {
        logger.warn("Worker heartbeat failed", { jobId: job.id, ...getErrorContext(err) });
      }
    }, HEARTBEAT_MS);

    const updateProgress: UpdateProgress = async (stage, progress, detail) => {
      await db
        .update(schema.jobs)
        .set({ stage, progress, detail: detail ? detail : sql`detail` })
        .where(eq(schema.jobs.id, job.id));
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
        throw new AppError("INTERNAL_ERROR", { message: `Unknown job type: ${job.type}` });
      }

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
    } catch (err: unknown) {
      await this.recordFailure(job, err, controller.signal);
    } finally {
      clearInterval(heartbeatTimer);
      this.abortControllers.delete(job.id);
    }
  }

  private async recordFailure(job: Job, err: unknown, signal: AbortSignal): Promise<void> {
    const db = getDb();

    if (signal.aborted && signal.reason === SHUTDOWN) {
      // Interrupted by shutdown, not by the job itself: hand it back without spending an attempt.
      await db
        .update(schema.jobs)
        .set({ status: "queued", lockedBy: null, leaseExpiresAt: null })
        .where(this.ownedBy(job.id));
      return;
    }

    const isAbort = signal.aborted || (err instanceof Error && err.name === "AbortError");
    const appErr =
      err instanceof AppError
        ? err
        : new AppError(isAbort ? "AI_TIMEOUT" : "INTERNAL_ERROR", {
            message: err instanceof Error ? err.message : String(err),
          });

    const attempt = (job.attempt || 0) + 1;
    const errorBody = formatErrorBody(appErr.code, "th", appErr.details);

    if (appErr.retryable && attempt < job.maxAttempts && !isAbort) {
      const backoffSec = attempt === 1 ? 10 : 40;
      await db
        .update(schema.jobs)
        .set({
          status: "queued",
          attempt,
          runAfter: new Date(Date.now() + backoffSec * 1000),
          lockedBy: null,
          leaseExpiresAt: null,
          error: errorBody,
        })
        .where(this.ownedBy(job.id));
      return;
    }

    const finished = await db
      .update(schema.jobs)
      .set({
        status: isAbort ? "canceled" : "failed",
        attempt,
        lockedBy: null,
        leaseExpiresAt: null,
        finishedAt: new Date(),
        error: errorBody,
      })
      .where(this.ownedBy(job.id))
      .returning({ id: schema.jobs.id });

    // Mirror a terminal source-processing failure onto the source, unless another worker now
    // owns the job. (A user cancel already set the job row to "canceled" itself.)
    const sourceId = (job.payload as Partial<SourceProcessingJobPayload> | null)?.sourceId;
    const ended = finished.length > 0 || signal.reason === CANCELED;
    if (job.type === "source_processing" && sourceId && ended) {
      await db
        .update(schema.sources)
        .set({ status: "failed", error: errorBody, updatedAt: new Date() })
        .where(eq(schema.sources.id, sourceId));
    }
  }

  private async requeueStaleJobs(): Promise<void> {
    try {
      await getDb()
        .update(schema.jobs)
        .set({ status: "queued", lockedBy: null, leaseExpiresAt: null })
        .where(and(eq(schema.jobs.status, "running"), lte(schema.jobs.leaseExpiresAt, new Date())));
    } catch (err: unknown) {
      // Expected on first boot before migrations have created the tables.
      logger.warn("Failed to requeue stale jobs", getErrorContext(err));
    }
  }
}

export const worker = new WorkerLoop();
