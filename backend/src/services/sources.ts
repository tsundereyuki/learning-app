import { and, asc, desc, eq, gt, ilike, inArray, lt, sql } from "drizzle-orm";
import { env } from "../config/env.ts";
import { getDb, schema } from "../db/client.ts";
import { AppError } from "../lib/errors.ts";
import { decodeFilename } from "../lib/filename.ts";
import { sha256 } from "../lib/hash.ts";
import { generateId } from "../lib/ids.ts";
import { logger } from "../lib/logger.ts";
import { sniffBytes } from "../processing/sniff.ts";
import { storage } from "../storage/local.ts";
import { containsPattern, pageLimit, parseDateCursor, requireTitle } from "./serializers.ts";

export interface CreateSourceFileInput {
  filename: string;
  bytes: Uint8Array;
  mime: string;
}

export class SourceService {
  public async createSource(params: {
    userId: string;
    files: CreateSourceFileInput[];
    title?: string;
    language?: "th" | "en";
  }) {
    const { userId, files: uploadedFiles, title, language } = params;
    const files = uploadedFiles?.map((file) => ({
      ...file,
      filename: decodeFilename(file.filename),
    }));

    if (!files || files.length === 0) {
      throw new AppError("VALIDATION_ERROR", { message: "At least one file must be uploaded" });
    }

    // 1. Sniff all files
    const sniffed = files.map((f) => {
      const result = sniffBytes(f.bytes);
      return { file: f, sniff: result };
    });

    if (sniffed.some((s) => s.sniff.sourceKind === "unsupported")) {
      throw new AppError("UNSUPPORTED_MEDIA_TYPE", {
        message: "Unsupported file type or content does not match extension",
      });
    }

    const imageCount = sniffed.filter((s) => s.sniff.sourceKind === "images").length;
    if (imageCount > 0 && imageCount < sniffed.length) {
      throw new AppError("VALIDATION_ERROR", {
        message: "Cannot mix image files with document files in a single source",
      });
    }

    let sourceKind: "images" | "txt" | "pdf" | "docx";

    if (imageCount > 0) {
      sourceKind = "images";
      if (files.length > env.MAX_IMAGES_PER_SOURCE) {
        throw new AppError("TOO_MANY_FILES", {
          message: `Too many images uploaded (max ${env.MAX_IMAGES_PER_SOURCE})`,
          details: { maxFiles: env.MAX_IMAGES_PER_SOURCE },
        });
      }
      for (const { file } of sniffed) {
        if (file.bytes.length > env.MAX_IMAGE_BYTES) {
          throw new AppError("FILE_TOO_LARGE", {
            message: `Image ${file.filename} exceeds maximum size of ${env.MAX_IMAGE_BYTES} bytes`,
            details: { maxBytes: env.MAX_IMAGE_BYTES },
          });
        }
      }
    } else {
      if (files.length !== 1) {
        throw new AppError("VALIDATION_ERROR", {
          message: "Documents must be uploaded one file at a time",
        });
      }
      const doc = sniffed[0];
      sourceKind = doc.sniff.sourceKind as "txt" | "pdf" | "docx";

      if (doc.file.bytes.length > env.MAX_DOCUMENT_BYTES) {
        throw new AppError("FILE_TOO_LARGE", {
          message: `Document exceeds maximum size of ${env.MAX_DOCUMENT_BYTES} bytes`,
          details: { maxBytes: env.MAX_DOCUMENT_BYTES },
        });
      }
    }

    const sourceId = generateId();
    const jobId = generateId();

    // Total size, and a hash over the full content of every file (in upload order).
    const totalSize = files.reduce((sum, f) => sum + f.bytes.length, 0);
    const contentHash = sha256(files.map((f) => sha256(f.bytes)).join(":"));

    const finalTitle = title?.trim() || files[0].filename.replace(/\.[^/.]+$/, "");

    const fileRecords: { idx: number; key: string; mime: string; size: number }[] = [];
    try {
      for (const [idx, { file, sniff }] of sniffed.entries()) {
        const ext = sniff.kind === "jpeg" ? "jpg" : sniff.kind;
        const key = `users/${userId}/sources/${sourceId}/${generateId()}.${ext}`;
        await storage.saveFile(key, file.bytes);
        fileRecords.push({ idx, key, mime: sniff.mime, size: file.bytes.length });
      }

      return await this.insertSourceRecords({
        userId,
        sourceId,
        jobId,
        title: finalTitle,
        kind: sourceKind,
        filenames: files.map((f) => f.filename),
        totalSize,
        contentHash,
        language,
        fileRecords,
      });
    } catch (error) {
      // Don't leave orphaned uploads behind when storage or the database write fails.
      await storage.deletePrefix(`users/${userId}/sources/${sourceId}`).catch(() => {});
      throw error;
    }
  }

  private async insertSourceRecords(params: {
    userId: string;
    sourceId: string;
    jobId: string;
    title: string;
    kind: "images" | "txt" | "pdf" | "docx";
    filenames: string[];
    totalSize: number;
    contentHash: string;
    language?: "th" | "en";
    fileRecords: { idx: number; key: string; mime: string; size: number }[];
  }) {
    const { userId, sourceId, jobId, kind: sourceKind, fileRecords, language } = params;
    const fileCount = params.filenames.length;
    return getDb().transaction(async (tx) => {
      const [src] = await tx
        .insert(schema.sources)
        .values({
          id: sourceId,
          userId,
          title: params.title,
          kind: sourceKind,
          originalFilenames: params.filenames,
          sizeBytes: params.totalSize,
          pageCount: sourceKind === "images" ? fileCount : 1,
          fileCount,
          language: language || "unknown",
          charCount: 0,
          status: "queued",
          extraction: {
            method: null,
            quality: null,
            pagesTotal: sourceKind === "images" ? fileCount : 1,
            pagesExtracted: 0,
            pagesFailed: [],
            warnings: [],
          },
          error: null,
          contentHash: params.contentHash,
          createdAt: new Date(),
          updatedAt: new Date(),
        })
        .returning();

      for (const rec of fileRecords) {
        await tx.insert(schema.sourceFiles).values({
          sourceId,
          idx: rec.idx,
          storageKey: rec.key,
          mime: rec.mime,
          sizeBytes: rec.size,
        });
      }

      const [job] = await tx
        .insert(schema.jobs)
        .values({
          id: jobId,
          userId,
          type: "source_processing",
          status: "queued",
          stage: "validating",
          progress: 0,
          attempt: 0,
          maxAttempts: 3,
          payload: { sourceId, userId },
          createdAt: new Date(),
        })
        .returning();

      return { source: src, job };
    });
  }

  public async getSource(userId: string, sourceId: string) {
    const db = getDb();
    const [source] = await db
      .select()
      .from(schema.sources)
      .where(and(eq(schema.sources.id, sourceId), eq(schema.sources.userId, userId)));

    if (!source) {
      throw new AppError("NOT_FOUND", { message: "Source not found" });
    }

    const [job] = await db
      .select({ id: schema.jobs.id })
      .from(schema.jobs)
      .where(
        and(
          eq(schema.jobs.userId, userId),
          eq(schema.jobs.type, "source_processing"),
          sql`${schema.jobs.payload}->>'sourceId' = ${sourceId}`,
        ),
      )
      .orderBy(desc(schema.jobs.createdAt))
      .limit(1);
    return { ...source, jobId: job?.id ?? null };
  }

  public async updateSource(userId: string, sourceId: string, title: string) {
    const db = getDb();
    const [updated] = await db
      .update(schema.sources)
      .set({
        title: requireTitle(title),
        updatedAt: new Date(),
      })
      .where(and(eq(schema.sources.id, sourceId), eq(schema.sources.userId, userId)))
      .returning();

    if (!updated) {
      throw new AppError("NOT_FOUND", { message: "Source not found" });
    }

    return updated;
  }

  public async listSources(params: {
    userId: string;
    status?: string;
    kind?: string;
    q?: string;
    limit?: number;
    cursor?: string;
  }) {
    const db = getDb();
    const limit = pageLimit(params.limit);

    const conditions = [eq(schema.sources.userId, params.userId)];

    if (params.status) {
      conditions.push(eq(schema.sources.status, params.status));
    }
    if (params.kind) {
      conditions.push(eq(schema.sources.kind, params.kind));
    }
    if (params.q?.trim()) {
      conditions.push(ilike(schema.sources.title, containsPattern(params.q)));
    }
    if (params.cursor) {
      conditions.push(lt(schema.sources.createdAt, parseDateCursor(params.cursor)));
    }

    const items = await db
      .select()
      .from(schema.sources)
      .where(and(...conditions))
      .orderBy(desc(schema.sources.createdAt))
      .limit(limit + 1);

    let nextCursor: string | null = null;
    if (items.length > limit) {
      items.pop();
      nextCursor = items[items.length - 1].createdAt.toISOString();
    }

    return { items, nextCursor };
  }

  public async getSourceFile(userId: string, sourceId: string, index: number) {
    if (!Number.isInteger(index) || index < 0) {
      throw new AppError("VALIDATION_ERROR", {
        message: "File index must be a non-negative integer",
      });
    }
    const db = getDb();
    await this.getSource(userId, sourceId); // Verify ownership

    const [fileRecord] = await db
      .select()
      .from(schema.sourceFiles)
      .where(and(eq(schema.sourceFiles.sourceId, sourceId), eq(schema.sourceFiles.idx, index)));

    if (!fileRecord) {
      throw new AppError("NOT_FOUND", { message: "Source file not found at index" });
    }

    const bytes = await storage.getFile(fileRecord.storageKey);
    return { bytes, mime: fileRecord.mime };
  }

  public async getSourceText(params: {
    userId: string;
    sourceId: string;
    limit?: number;
    cursor?: string;
  }) {
    const { userId, sourceId } = params;
    const source = await this.getSource(userId, sourceId);

    if (
      source.status === "queued" ||
      source.status === "processing" ||
      source.status === "failed"
    ) {
      throw new AppError("SOURCE_NOT_READY", { message: "Source text is not ready" });
    }

    const db = getDb();
    const limit = pageLimit(params.limit);
    const conditions = [eq(schema.sourceChunks.sourceId, sourceId)];

    if (params.cursor) {
      const cursorIdx = Number.parseInt(params.cursor, 10);
      if (Number.isNaN(cursorIdx)) {
        throw new AppError("VALIDATION_ERROR", { message: "Invalid pagination cursor" });
      }
      conditions.push(gt(schema.sourceChunks.idx, cursorIdx));
    }

    const chunks = await db
      .select()
      .from(schema.sourceChunks)
      .where(and(...conditions))
      .orderBy(asc(schema.sourceChunks.idx))
      .limit(limit + 1);

    let nextCursor: string | null = null;
    if (chunks.length > limit) {
      chunks.pop();
      nextCursor = chunks[chunks.length - 1].idx.toString();
    }

    const items = chunks.map((c) => ({
      id: `c${c.idx}`,
      index: c.idx,
      page: c.page,
      text: c.text,
      charCount: c.charCount,
    }));

    return { items, nextCursor };
  }

  public async retrySource(userId: string, sourceId: string) {
    await this.getSource(userId, sourceId); // Verify ownership (404 before 409)

    return getDb().transaction(async (tx) => {
      // The status guard makes concurrent retries enqueue at most one job.
      const [updatedSource] = await tx
        .update(schema.sources)
        .set({ status: "queued", error: null, updatedAt: new Date() })
        .where(
          and(
            eq(schema.sources.id, sourceId),
            eq(schema.sources.userId, userId),
            inArray(schema.sources.status, ["failed", "partial"]),
          ),
        )
        .returning();

      if (!updatedSource) {
        throw new AppError("JOB_NOT_RETRYABLE", {
          message: "Only failed or partial sources can be retried",
        });
      }

      const [job] = await tx
        .insert(schema.jobs)
        .values({
          id: generateId(),
          userId,
          type: "source_processing",
          status: "queued",
          stage: "validating",
          progress: 0,
          attempt: 0,
          maxAttempts: 3,
          payload: { sourceId, userId },
        })
        .returning();

      return { source: updatedSource, job };
    });
  }

  public async deleteSource(userId: string, sourceId: string, keepMaterials = false) {
    await this.getSource(userId, sourceId); // Verify ownership

    await getDb().transaction(async (tx) => {
      // Pending work for this source would only fail once it is gone. A running worker sees the
      // canceled status and discards its result.
      await tx
        .update(schema.jobs)
        .set({ status: "canceled", lockedBy: null, leaseExpiresAt: null, finishedAt: new Date() })
        .where(
          and(
            eq(schema.jobs.userId, userId),
            inArray(schema.jobs.status, ["queued", "running"]),
            sql`${schema.jobs.payload}->>'sourceId' = ${sourceId}`,
          ),
        );

      const derived = await tx
        .select()
        .from(schema.materials)
        .where(and(eq(schema.materials.sourceId, sourceId), eq(schema.materials.userId, userId)));

      if (keepMaterials) {
        // Kept materials lose their source link and the quoted source text in their refs.
        for (const mat of derived) {
          const content = mat.content;
          if (content && typeof content === "object") stripQuotesFromRefs(content);
          await tx
            .update(schema.materials)
            .set({ sourceId: null, content, updatedAt: new Date() })
            .where(eq(schema.materials.id, mat.id));
        }
      } else if (derived.length > 0) {
        // Study sessions, answers and card progress cascade with the materials.
        await tx.delete(schema.materials).where(
          inArray(
            schema.materials.id,
            derived.map((mat) => mat.id),
          ),
        );
      }

      // Files, chunks and source-linked conversations cascade with the source row.
      await tx
        .delete(schema.sources)
        .where(and(eq(schema.sources.id, sourceId), eq(schema.sources.userId, userId)));
    });

    // Remove the uploads only once the rows are gone, so a failed delete leaves a usable source.
    // A storage failure here just leaves unreachable files behind.
    await storage.deletePrefix(`users/${userId}/sources/${sourceId}`).catch((error: unknown) => {
      logger.warn("Failed to delete source uploads", {
        sourceId,
        error: error instanceof Error ? error.message : String(error),
      });
    });
  }
}

function stripQuotesFromRefs(obj: any): void {
  if (!obj || typeof obj !== "object") return;
  if (Array.isArray(obj)) {
    for (const item of obj) stripQuotesFromRefs(item);
  } else {
    if ("sourceRefs" in obj && Array.isArray(obj.sourceRefs)) {
      for (const ref of obj.sourceRefs) {
        if (ref && typeof ref === "object") {
          ref.quote = null;
        }
      }
    }
    for (const key of Object.keys(obj)) {
      stripQuotesFromRefs(obj[key]);
    }
  }
}

export const sourceService = new SourceService();
