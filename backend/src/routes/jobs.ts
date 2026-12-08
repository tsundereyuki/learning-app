import { and, desc, eq, or } from "drizzle-orm";
import { Elysia, t } from "elysia";
import { getDb, schema } from "../db/client.ts";
import { AppError } from "../lib/errors.ts";
import { authPlugin } from "../plugins/auth.ts";
import { serializeJob } from "../services/serializers.ts";
import { worker } from "../worker/loop.ts";

async function findOwnedJob(userId: string, jobId: string) {
  const [job] = await getDb()
    .select()
    .from(schema.jobs)
    .where(and(eq(schema.jobs.id, jobId), eq(schema.jobs.userId, userId)));
  if (!job) throw new AppError("NOT_FOUND", { message: "Job not found" });
  return job;
}

export const jobRoutes = new Elysia({ prefix: "/v1/jobs" })
  .use(authPlugin)
  .get("/:id", async ({ user, params }) => serializeJob(await findOwnedJob(user.id, params.id)), {
    params: t.Object({ id: t.String() }),
    detail: { tags: ["Jobs"], summary: "Get background job status" },
  })
  .get(
    "",
    async ({ user, query }) => {
      const conditions = [eq(schema.jobs.userId, user.id)];
      if (query.active === "true") {
        conditions.push(or(eq(schema.jobs.status, "queued"), eq(schema.jobs.status, "running"))!);
      }

      const jobs = await getDb()
        .select()
        .from(schema.jobs)
        .where(and(...conditions))
        .orderBy(desc(schema.jobs.createdAt));

      return { items: jobs.map(serializeJob) };
    },
    {
      query: t.Object({ active: t.Optional(t.String()) }),
      detail: { tags: ["Jobs"], summary: "List user jobs" },
    },
  )
  .post(
    "/:id/retry",
    async ({ user, params, set }) => {
      const job = await findOwnedJob(user.id, params.id);
      const error = job.error as { retryable?: boolean } | null;
      if (job.status !== "failed" || !error?.retryable) {
        throw new AppError("JOB_NOT_RETRYABLE", { message: "Job is not in a retryable state" });
      }

      const [updated] = await getDb()
        .update(schema.jobs)
        .set({
          status: "queued",
          attempt: 0,
          stage: "validating",
          progress: 0,
          error: null,
          runAfter: new Date(),
        })
        // The status guard keeps two concurrent retries from both re-queueing the job.
        .where(and(eq(schema.jobs.id, job.id), eq(schema.jobs.status, "failed")))
        .returning();
      if (!updated) {
        throw new AppError("JOB_NOT_RETRYABLE", { message: "Job is not in a retryable state" });
      }

      set.status = 202;
      return serializeJob(updated);
    },
    {
      params: t.Object({ id: t.String() }),
      detail: { tags: ["Jobs"], summary: "Retry a failed job" },
    },
  )
  .post(
    "/:id/cancel",
    async ({ user, params }) => {
      const job = await findOwnedJob(user.id, params.id);
      if (job.status !== "queued" && job.status !== "running") {
        throw new AppError("JOB_NOT_RETRYABLE", {
          message: "Job is not queued or running and cannot be canceled",
        });
      }

      worker.cancelJob(job.id);

      const [updated] = await getDb()
        .update(schema.jobs)
        .set({ status: "canceled", finishedAt: new Date() })
        .where(eq(schema.jobs.id, job.id))
        .returning();

      return serializeJob(updated);
    },
    {
      params: t.Object({ id: t.String() }),
      detail: { tags: ["Jobs"], summary: "Cancel a queued or running job" },
    },
  );
