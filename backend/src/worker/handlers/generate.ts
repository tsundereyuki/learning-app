import { eq } from "drizzle-orm";
import { type MaterialType, generateMaterial } from "../../ai/pipeline/generate.ts";
import { getGenerationProvider } from "../../ai/providers/factory.ts";
import { getDb, schema } from "../../db/client.ts";
import { AppError } from "../../lib/errors.ts";
import type { ChunkItem } from "../../processing/retrieval.ts";
import type { UpdateProgress } from "../loop.ts";

export interface GenerateJobPayload {
  materialId?: string;
  sourceId: string;
  userId: string;
  type: MaterialType;
  title?: string;
  options: Record<string, any>;
}

export async function processGenerateJob(
  payload: GenerateJobPayload,
  updateProgress: UpdateProgress,
  signal: AbortSignal,
): Promise<{ materialId: string }> {
  const db = getDb();
  const { sourceId, userId, type, options, title } = payload;

  await updateProgress("preparing_context", 15);

  const [user] = await db.select().from(schema.users).where(eq(schema.users.id, userId));
  if (!user) {
    throw new AppError("NOT_FOUND", { message: "User not found" });
  }

  const [source] = await db.select().from(schema.sources).where(eq(schema.sources.id, sourceId));
  if (!source || source.userId !== userId) {
    throw new AppError("NOT_FOUND", { message: "Source not found" });
  }
  if (source.status !== "ready" && source.status !== "partial") {
    // Not retryable inside this job: the source will not become ready by waiting a few seconds.
    throw new AppError("SOURCE_NOT_READY", {
      message: "Source is not ready for generation",
      retryable: false,
    });
  }

  const rows = await db
    .select()
    .from(schema.sourceChunks)
    .where(eq(schema.sourceChunks.sourceId, sourceId))
    .orderBy(schema.sourceChunks.idx);
  const chunks: ChunkItem[] = rows.map((c) => ({
    id: `c${c.idx}`,
    index: c.idx,
    page: c.page,
    text: c.text,
    charCount: c.charCount,
  }));
  if (chunks.length === 0) {
    throw new AppError("NO_EXTRACTABLE_CONTENT", { message: "Source has no extracted text" });
  }
  throwIfAborted(signal);

  await updateProgress("generating", 35);

  const result = await generateMaterial(
    {
      type,
      sourceTitle: source.title,
      sourceLanguage: source.language,
      options,
      chunks,
      userPreferences: (user.preferences as GenerateUserPreferences | null) || {},
    },
    getGenerationProvider(),
    signal,
  );

  throwIfAborted(signal);
  await updateProgress("validating_output", 85);
  await updateProgress("saving", 95);

  const finalTitle = title?.trim() || result.title;
  const generated = {
    title: finalTitle,
    content: result.content,
    options: result.options,
    generatedBy: result.generatedBy,
  };

  if (payload.materialId) {
    await db
      .update(schema.materials)
      .set({ ...generated, updatedAt: new Date() })
      .where(eq(schema.materials.id, payload.materialId));
    return { materialId: payload.materialId };
  }

  const [inserted] = await db
    .insert(schema.materials)
    .values({ userId, sourceId, type, isSaved: false, ...generated })
    .returning({ id: schema.materials.id });
  return { materialId: inserted.id };
}

type GenerateUserPreferences = { contentLanguage?: string; level?: string };

/** Stops before writing results once the job has been canceled or the worker is stopping. */
function throwIfAborted(signal: AbortSignal): void {
  if (signal.aborted) throw new AppError("AI_TIMEOUT", { message: "Generation was interrupted" });
}
