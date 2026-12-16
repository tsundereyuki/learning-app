import { eq } from "drizzle-orm";
import { getExtractionProvider } from "../../ai/providers/factory.ts";
import type { ExtractionProvider } from "../../ai/providers/types.ts";
import type { ExtractionOutput } from "../../ai/schemas/extraction.ts";
import { env } from "../../config/env.ts";
import { getDb, schema } from "../../db/client.ts";
import { AppError } from "../../lib/errors.ts";
import { type RawPageText, chunkPages } from "../../processing/chunker.ts";
import { extractDocxText } from "../../processing/docx.ts";
import { normalizeImage } from "../../processing/images.ts";
import { detectLanguage } from "../../processing/language.ts";
import { parsePdfText, renderPdfPageToJpeg } from "../../processing/pdf.ts";
import { runInSandbox } from "../../processing/sandbox.ts";
import { decodeText } from "../../processing/txt.ts";
import { storage } from "../../storage/local.ts";
import type { UpdateProgress } from "../loop.ts";

export interface SourceProcessingJobPayload {
  sourceId: string;
  userId: string;
}

type ExtractionMethod = "direct_text" | "vision_ocr" | "hybrid";
type Quality = ExtractionOutput["legibility"];
type Warning = { code: string; message: string; page: number | null };

const QUALITY_RANK: Record<Quality, number> = { good: 0, fair: 1, poor: 2, unreadable: 3 };
const MIN_USABLE_CHARS = 20;
/** Warnings that describe the source but do not mean any content was lost. */
const INFORMATIONAL_WARNINGS = new Set(["EMBEDDED_IMAGES_NOT_ANALYZED"]);
/** Provider errors that affect every page alike; continuing page by page cannot help. */
const FATAL_PROVIDER_CODES = new Set(["AI_NOT_CONFIGURED"]);
const TEXT_EXTRACTION_TIMEOUT_MS = 60_000;
/** Time budget per OCR'd page (render plus OCR, including provider retries). */
const OCR_MS_PER_PAGE = 120_000;

/** Mutable accumulator shared by the per-kind extractors. */
class ExtractionState {
  method: ExtractionMethod = "direct_text";
  quality: Quality = "good";
  pagesTotal = 1;
  readonly pages: RawPageText[] = [];
  readonly pagesFailed: number[] = [];
  readonly warnings: Warning[] = [];
  /** Most recent page-level failure, reported if no page produced usable text. */
  lastError: AppError | null = null;

  /** Keeps the worst page legibility seen ("good" < "fair" < "poor" < "unreadable"). */
  noteQuality(quality: Quality): void {
    if (QUALITY_RANK[quality] > QUALITY_RANK[this.quality]) this.quality = quality;
  }

  failPage(page: number, err?: unknown): void {
    if (!this.pagesFailed.includes(page)) this.pagesFailed.push(page);
    if (err instanceof AppError) this.lastError = err;
    this.warnings.push({
      code: "EXTRACTION_PAGE_FAILED",
      message: `ไม่สามารถอ่านข้อความจากหน้าที่ ${page} ได้`,
      page,
    });
  }

  /** Runs OCR on one page image and records its text, legibility, and any failure. */
  async ocrPage(
    provider: ExtractionProvider,
    page: number,
    image: Uint8Array,
    languageHint: "th" | "en" | undefined,
    signal: AbortSignal,
  ): Promise<void> {
    let result: ExtractionOutput;
    try {
      result = await provider.extractPage(
        { image, mime: "image/jpeg", pageHint: page, languageHint },
        { signal },
      );
    } catch (err) {
      if (signal.aborted) throw err;
      if (err instanceof AppError && FATAL_PROVIDER_CODES.has(err.code)) throw err;
      this.failPage(page, err);
      return;
    }

    this.noteQuality(result.legibility);
    if (result.legibility === "unreadable") {
      this.pagesFailed.push(page);
      this.warnings.push({
        code: "PAGE_UNREADABLE",
        message: `หน้าที่ ${page} ไม่ชัดเจนหรืออ่านข้อความไม่ได้`,
        page,
      });
    }

    const text = result.blocks
      .map((b) => (b.type === "diagram" ? `[แผนภาพ: ${b.text}]` : b.text))
      .filter((t) => t.trim().length > 0)
      .join("\n\n");
    if (text) this.pages.push({ page, text });
  }
}

function throwIfAborted(signal: AbortSignal): void {
  if (signal.aborted) throw new AppError("AI_TIMEOUT", { message: "Job aborted" });
}

export async function processSourceJob(
  jobId: string,
  payload: SourceProcessingJobPayload,
  updateProgress: UpdateProgress,
  signal: AbortSignal,
): Promise<{ sourceId: string }> {
  const db = getDb();
  const { sourceId } = payload;

  const [source] = await db.select().from(schema.sources).where(eq(schema.sources.id, sourceId));
  if (!source) {
    throw new AppError("NOT_FOUND", { message: "Source not found" });
  }

  await db
    .update(schema.sources)
    .set({ status: "processing", error: null, updatedAt: new Date() })
    .where(eq(schema.sources.id, sourceId));

  const files = await db
    .select()
    .from(schema.sourceFiles)
    .where(eq(schema.sourceFiles.sourceId, sourceId))
    .orderBy(schema.sourceFiles.idx);
  if (files.length === 0) {
    throw new AppError("FILE_CORRUPT", { message: "Source has no files associated" });
  }

  await updateProgress("validating", 10);

  const state = new ExtractionState();
  const languageHint =
    source.language === "th" || source.language === "en" ? source.language : undefined;

  if (source.kind === "images") {
    await extractImages(files, state, languageHint, updateProgress, signal);
  } else if (source.kind === "txt") {
    await updateProgress("extracting_text", 40);
    const decoded = decodeText(await storage.getFile(files[0].storageKey));
    state.pages.push({ page: 1, text: decoded.text });
  } else if (source.kind === "docx") {
    await updateProgress("extracting_text", 40);
    const fileBytes = await storage.getFile(files[0].storageKey);
    const docx = await runInSandbox(
      jobId,
      TEXT_EXTRACTION_TIMEOUT_MS,
      () => extractDocxText(fileBytes),
      signal,
    );
    state.warnings.push(...docx.warnings);
    state.pages.push({ page: 1, text: docx.text });
  } else if (source.kind === "pdf") {
    await extractPdf(jobId, files[0].storageKey, state, languageHint, updateProgress, signal);
  } else {
    throw new AppError("UNSUPPORTED_MEDIA_TYPE", {
      message: `Unsupported source kind: ${source.kind}`,
    });
  }

  throwIfAborted(signal);
  await updateProgress("chunking", 85);

  const fullText = state.pages
    .map((p) => p.text)
    .join("\n\n")
    .trim();
  if (fullText.length < MIN_USABLE_CHARS) {
    // When every page failed for the same underlying reason (provider outage, missing
    // renderer), report that reason: it may be retryable, unlike "no content".
    if (state.lastError && state.pages.length === 0) throw state.lastError;
    if (state.method !== "direct_text" && state.quality === "unreadable") {
      throw new AppError("IMAGE_UNREADABLE", {
        message: "ภาพไม่ชัดเจนหรือไม่สามารถอ่านข้อความได้",
      });
    }
    throw new AppError("NO_EXTRACTABLE_CONTENT", {
      message: "ไม่พบข้อความที่สามารถนำมาใช้งานได้",
    });
  }

  const chunks = chunkPages(state.pages, env.CHUNK_TARGET_CHARS, env.CHUNK_OVERLAP_CHARS);

  await updateProgress("finalizing", 95);
  throwIfAborted(signal);

  const isPartial =
    state.pagesFailed.length > 0 ||
    state.quality === "poor" ||
    state.warnings.some((w) => !INFORMATIONAL_WARNINGS.has(w.code));
  const failed = new Set(state.pagesFailed);
  const pagesExtracted = state.pages.filter((p) => p.page === null || !failed.has(p.page)).length;

  await db.transaction(async (tx) => {
    // Replace chunks from any earlier attempt.
    await tx.delete(schema.sourceChunks).where(eq(schema.sourceChunks.sourceId, sourceId));

    if (chunks.length > 0) {
      await tx.insert(schema.sourceChunks).values(
        chunks.map((c) => ({
          sourceId,
          idx: c.idx,
          page: c.page,
          text: c.text,
          charCount: c.charCount,
        })),
      );
    }

    await tx
      .update(schema.sources)
      .set({
        status: isPartial ? "partial" : "ready",
        language: detectLanguage(fullText),
        charCount: fullText.length,
        pageCount: state.pagesTotal,
        extraction: {
          method: state.method,
          quality: state.quality,
          pagesTotal: state.pagesTotal,
          pagesExtracted,
          pagesFailed: [...state.pagesFailed].sort((a, b) => a - b),
          warnings: state.warnings,
        },
        error: null,
        updatedAt: new Date(),
      })
      .where(eq(schema.sources.id, sourceId));
  });

  return { sourceId };
}

async function extractImages(
  files: { storageKey: string }[],
  state: ExtractionState,
  languageHint: "th" | "en" | undefined,
  updateProgress: UpdateProgress,
  signal: AbortSignal,
): Promise<void> {
  state.method = "vision_ocr";
  state.pagesTotal = files.length;
  await updateProgress("normalizing_images", 20);

  const provider = getExtractionProvider();
  for (const [i, file] of files.entries()) {
    throwIfAborted(signal);
    const page = i + 1;

    let image: Uint8Array;
    try {
      const normalized = await normalizeImage(await storage.getFile(file.storageKey));
      image = normalized.buffer;
      // Keep the normalized copy so retries and previews use the oriented, stripped image.
      await storage.saveFile(file.storageKey, image);
    } catch (err) {
      // One bad photo should not sink the whole set.
      if (!(err instanceof AppError)) throw err;
      state.failPage(page, err);
      continue;
    }

    await updateProgress("ocr", Math.round(20 + (60 * page) / files.length), {
      page,
      pagesTotal: files.length,
    });
    await state.ocrPage(provider, page, image, languageHint, signal);
  }
}

async function extractPdf(
  jobId: string,
  storageKey: string,
  state: ExtractionState,
  languageHint: "th" | "en" | undefined,
  updateProgress: UpdateProgress,
  signal: AbortSignal,
): Promise<void> {
  await updateProgress("extracting_text", 30);

  const fileBytes = await storage.getFile(storageKey);
  const pdf = await runInSandbox(
    jobId,
    TEXT_EXTRACTION_TIMEOUT_MS,
    () => parsePdfText(fileBytes, env.MAX_PDF_PAGES),
    signal,
  );
  state.pagesTotal = pdf.totalPageCount;
  state.method = pdf.isAllImageOnly ? "vision_ocr" : pdf.isHybrid ? "hybrid" : "direct_text";

  if (state.method === "direct_text") {
    state.warnings.push({
      code: "EMBEDDED_IMAGES_NOT_ANALYZED",
      message: "รูปภาพที่ฝังอยู่ในเอกสาร PDF ไม่ได้ถูกนำมาวิเคราะห์",
      page: null,
    });
    for (const p of pdf.pages) {
      if (p.text) state.pages.push({ page: p.pageNumber, text: p.text });
    }
    return;
  }

  // Vision OCR or hybrid: text-layer pages are used as-is (hybrid only); pages without a usable
  // text layer are rendered and OCR'd, up to OCR_PAGE_CAP of them.
  const ocrTargets: number[] = [];
  let skippedByCap = 0;
  for (const p of pdf.pages) {
    if (!p.isImageOnly) {
      state.pages.push({ page: p.pageNumber, text: p.text });
    } else if (ocrTargets.length < env.OCR_PAGE_CAP) {
      ocrTargets.push(p.pageNumber);
    } else {
      skippedByCap++;
    }
  }
  if (pdf.pages.some((p) => p.isGarbled)) {
    state.warnings.push({
      code: "PDF_TEXT_LAYER_UNREADABLE",
      message: "ข้อความบางหน้าใน PDF ใช้ฟอนต์ที่อ่านไม่ได้ จึงอ่านจากภาพของหน้าแทน",
      page: null,
    });
  }

  const provider = getExtractionProvider();
  const filePath = storage.getFilePath(storageKey);
  const ocrBudgetMs = Math.max(180_000, ocrTargets.length * OCR_MS_PER_PAGE);

  await runInSandbox(
    jobId,
    ocrBudgetMs,
    async (tempDir, sandboxSignal) => {
      for (const [i, page] of ocrTargets.entries()) {
        throwIfAborted(sandboxSignal);
        await updateProgress("ocr", Math.round(30 + (50 * (i + 1)) / ocrTargets.length), {
          page,
          pagesTotal: pdf.totalPageCount,
        });

        let image: Uint8Array;
        try {
          image = await renderPdfPageToJpeg(filePath, page, tempDir, 150, 30_000, sandboxSignal);
        } catch (err) {
          if (sandboxSignal.aborted) throw err;
          state.failPage(page, err);
          continue;
        }
        await state.ocrPage(provider, page, image, languageHint, sandboxSignal);
      }
    },
    signal,
  );

  // Keep page order stable for chunking when text-layer and OCR pages are interleaved.
  state.pages.sort((a, b) => (a.page ?? 0) - (b.page ?? 0));

  if (skippedByCap > 0) {
    const firstSkipped = pdf.pages.filter((p) => p.isImageOnly)[env.OCR_PAGE_CAP]?.pageNumber;
    state.warnings.push({
      code: "OCR_PAGE_CAP",
      message: `อ่านหน้าที่เป็นภาพได้สูงสุด ${env.OCR_PAGE_CAP} หน้า ข้ามไป ${skippedByCap} หน้า`,
      page: firstSkipped ?? null,
    });
  }
}
