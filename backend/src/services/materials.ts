import { and, desc, eq, ilike, inArray, lt } from "drizzle-orm";
import { getDb, schema } from "../db/client.ts";
import { AppError } from "../lib/errors.ts";
import { sha256 } from "../lib/hash.ts";
import { generateId } from "../lib/ids.ts";
import { checkAndIncrementGenerationQuota } from "./quota.ts";
import {
  containsPattern,
  pageLimit,
  parseDateCursor,
  requireTitle,
  toMaterialSummary,
} from "./serializers.ts";

/** JSON with object keys sorted, so equal options always produce the same dedupe key. */
function stableStringify(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(",")}]`;
  if (value && typeof value === "object") {
    const entries = Object.entries(value as Record<string, unknown>)
      .filter(([, item]) => item !== undefined)
      .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
    return `{${entries.map(([key, item]) => `${JSON.stringify(key)}:${stableStringify(item)}`).join(",")}}`;
  }
  return JSON.stringify(value ?? null);
}

export class MaterialService {
  public async createMaterial(params: {
    userId: string;
    type: "summary" | "flashcards" | "quiz";
    sourceId: string;
    title?: string;
    options: Record<string, any>;
  }) {
    const { userId, type, sourceId, title, options } = params;
    const db = getDb();

    // 1. Consent check
    const [user] = await db.select().from(schema.users).where(eq(schema.users.id, userId));
    if (!user || !user.consentVersion) {
      throw new AppError("CONSENT_REQUIRED", { message: "AI consent required" });
    }

    // 2. Source ready check
    const [source] = await db
      .select()
      .from(schema.sources)
      .where(and(eq(schema.sources.id, sourceId), eq(schema.sources.userId, userId)));

    if (!source) {
      throw new AppError("NOT_FOUND", { message: "Source not found" });
    }

    if (source.status !== "ready" && source.status !== "partial") {
      throw new AppError("SOURCE_NOT_READY", { message: "Source is not ready for generation" });
    }

    // 3. Deduplicate (same user, source, type and options), charge quota and enqueue as one
    // atomic step, so concurrent identical requests produce a single job and a single charge.
    const dedupeKey = sha256(`${userId}:${sourceId}:${type}:${stableStringify(options ?? {})}`);

    return db.transaction(async (tx) => {
      const [activeJob] = await tx
        .select()
        .from(schema.jobs)
        .where(
          and(
            eq(schema.jobs.userId, userId),
            eq(schema.jobs.dedupeKey, dedupeKey),
            inArray(schema.jobs.status, ["queued", "running"]),
          ),
        )
        .limit(1);
      if (activeJob) return { job: activeJob };

      await checkAndIncrementGenerationQuota(userId);

      const [job] = await tx
        .insert(schema.jobs)
        .values({
          id: generateId(),
          userId,
          type: `generate_${type}`,
          status: "queued",
          stage: "preparing_context",
          progress: 0,
          attempt: 0,
          maxAttempts: 3,
          dedupeKey,
          payload: {
            sourceId,
            userId,
            type,
            title: title?.trim() || undefined,
            options: options ?? {},
          },
        })
        .returning();

      return { job };
    });
  }

  public async getMaterial(userId: string, materialId: string) {
    const db = getDb();
    const [material] = await db
      .select()
      .from(schema.materials)
      .where(and(eq(schema.materials.id, materialId), eq(schema.materials.userId, userId)));

    if (!material) {
      throw new AppError("NOT_FOUND", { message: "Material not found" });
    }

    return material;
  }

  public async updateMaterial(params: {
    userId: string;
    materialId: string;
    title?: string;
    isSaved?: boolean;
  }) {
    const { userId, materialId, title, isSaved } = params;
    const db = getDb();

    const updates: Record<string, any> = { updatedAt: new Date() };
    if (title !== undefined) updates.title = requireTitle(title);
    if (isSaved !== undefined) updates.isSaved = isSaved;

    const [updated] = await db
      .update(schema.materials)
      .set(updates)
      .where(and(eq(schema.materials.id, materialId), eq(schema.materials.userId, userId)))
      .returning();

    if (!updated) {
      throw new AppError("NOT_FOUND", { message: "Material not found" });
    }

    return updated;
  }

  public async listMaterials(params: {
    userId: string;
    type?: string;
    sourceId?: string;
    saved?: boolean;
    q?: string;
    limit?: number;
    cursor?: string;
  }) {
    const db = getDb();
    const limit = pageLimit(params.limit);

    const conditions = [eq(schema.materials.userId, params.userId)];

    if (params.type) {
      conditions.push(eq(schema.materials.type, params.type));
    }
    if (params.sourceId) {
      conditions.push(eq(schema.materials.sourceId, params.sourceId));
    }
    if (params.saved !== undefined) {
      conditions.push(eq(schema.materials.isSaved, params.saved));
    }
    if (params.q?.trim()) {
      conditions.push(ilike(schema.materials.title, containsPattern(params.q)));
    }
    if (params.cursor) {
      conditions.push(lt(schema.materials.createdAt, parseDateCursor(params.cursor)));
    }

    const items = await db
      .select()
      .from(schema.materials)
      .where(and(...conditions))
      .orderBy(desc(schema.materials.createdAt))
      .limit(limit + 1);

    let nextCursor: string | null = null;
    if (items.length > limit) {
      items.pop();
      nextCursor = items[items.length - 1].createdAt.toISOString();
    }

    return { items: items.map(toMaterialSummary), nextCursor };
  }

  public async deleteMaterial(userId: string, materialId: string) {
    await this.getMaterial(userId, materialId); // verify ownership
    // Study sessions, answers and card progress cascade with the material.
    await getDb()
      .delete(schema.materials)
      .where(and(eq(schema.materials.id, materialId), eq(schema.materials.userId, userId)));
  }

  public async getFlashcardProgress(userId: string, materialId: string) {
    const material = await this.getMaterial(userId, materialId);
    if (material.type !== "flashcards") {
      throw new AppError("VALIDATION_ERROR", { message: "Material is not a flashcards deck" });
    }

    const db = getDb();
    const cards = (material.content as any)?.cards || [];

    const existingProgress = await db
      .select()
      .from(schema.cardProgress)
      .where(
        and(eq(schema.cardProgress.userId, userId), eq(schema.cardProgress.materialId, materialId)),
      );

    const progressMap = new Map(existingProgress.map((p) => [p.cardId, p]));
    const now = new Date().toISOString();

    const items = cards
      .filter((c: any) => c && typeof c.id === "string")
      .map((c: any) => {
        const prog = progressMap.get(c.id);
        if (prog) {
          return {
            cardId: prog.cardId,
            dueAt: prog.dueAt.toISOString(),
            box: prog.box,
            lastRating: prog.lastRating,
          };
        }
        // Unreviewed card returns dueAt = now, box = 1
        return {
          cardId: c.id,
          dueAt: now,
          box: 1,
          lastRating: null,
        };
      });

    return { items };
  }
}

export const materialService = new MaterialService();
