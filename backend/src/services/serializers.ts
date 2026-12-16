import type { schema } from "../db/client.ts";
import { AppError } from "../lib/errors.ts";

type JobRow = typeof schema.jobs.$inferSelect;
type SourceRow = typeof schema.sources.$inferSelect;
type MaterialRow = typeof schema.materials.$inferSelect;

const toIso = (date: Date | null | undefined) => (date ? date.toISOString() : null);

/** Public job shape shared by every route that returns a job. */
export function serializeJob(job: JobRow) {
  const payload = job.payload as { sourceId?: string; materialId?: string } | null;
  return {
    sourceId: payload?.sourceId ?? null,
    materialId: payload?.materialId ?? null,
    id: job.id,
    type: job.type,
    status: job.status,
    stage: job.stage,
    progress: job.progress,
    detail: job.detail,
    attempt: job.attempt,
    error: job.error,
    result: job.result,
    createdAt: job.createdAt.toISOString(),
    startedAt: toIso(job.startedAt),
    finishedAt: toIso(job.finishedAt),
  };
}

export function serializeSource<T extends Pick<SourceRow, "createdAt" | "updatedAt">>(source: T) {
  return {
    ...source,
    createdAt: source.createdAt.toISOString(),
    updatedAt: source.updatedAt.toISOString(),
  };
}

export function serializeMaterial<T extends Pick<MaterialRow, "createdAt" | "updatedAt">>(
  material: T,
) {
  return {
    ...material,
    createdAt: material.createdAt.toISOString(),
    updatedAt: material.updatedAt.toISOString(),
  };
}

/** Material list item: everything except the (potentially large) content, plus an item count. */
export function toMaterialSummary(material: MaterialRow) {
  const { content, ...rest } = material;
  const body = content as {
    keyPoints?: unknown[];
    cards?: unknown[];
    questions?: unknown[];
  } | null;
  const items =
    material.type === "summary"
      ? body?.keyPoints
      : material.type === "flashcards"
        ? body?.cards
        : material.type === "quiz"
          ? body?.questions
          : undefined;
  return { ...rest, itemCount: items?.length ?? 0 };
}

/** Clamps a page size query value to 1..50 (default 20). */
export function pageLimit(limit: number | undefined): number {
  return Math.min(Math.max(limit || 20, 1), 50);
}

/** Parses a timestamp pagination cursor, rejecting values that are not valid dates. */
export function parseDateCursor(cursor: string): Date {
  const date = new Date(cursor);
  if (Number.isNaN(date.getTime())) {
    throw new AppError("VALIDATION_ERROR", { message: "Invalid pagination cursor" });
  }
  return date;
}

/** Builds an ILIKE pattern matching `query` anywhere, with LIKE wildcards in it escaped. */
export function containsPattern(query: string): string {
  return `%${query.trim().replace(/[\\%_]/g, "\\$&")}%`;
}

/** Trims a title and rejects an empty result. */
export function requireTitle(title: string, field = "title"): string {
  const trimmed = title.trim();
  if (!trimmed) {
    throw new AppError("VALIDATION_ERROR", {
      message: `The ${field} must not be empty`,
      details: { field },
    });
  }
  return trimmed;
}

/** Truncates text to at most `max` characters without splitting a surrogate pair. */
export function truncateText(text: string, max: number): string {
  const chars = Array.from(text);
  return chars.length <= max ? text : chars.slice(0, max).join("");
}
