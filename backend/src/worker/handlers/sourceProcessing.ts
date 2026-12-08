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

/** Mutable accumulator shared by the per-kind extractors. */
class ExtractionState {
  method: ExtractionMethod = "direct_text";
  quality: Quality = "good";
  pagesTotal = 1;
  readonly pages: RawPageText[] = [];
  readonly pagesFailed: number[] = [];
  readonly warnings: Warning[] = [];

  /** Keeps the worst page legibility seen ("good" < "fair" < "poor" < "unreadable"). */
  noteQuality(quality: Quality): void {
    if (QUALITY_RANK[quality] > QUALITY_RANK[this.quality]) this.quality = quality;
  }

  failPage(page: number): void {
    this.pagesFailed.push(page);
    this.warnings.push({
      code: "EXTRACTION_PAGE_FAILED",
      message: `การสกัดข้อความหน้าที่ ${page} ล้มเหลว`,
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
      this.failPage(page);
      return;
    }

    this.noteQuality(result.legibility);
    if (result.legibility === "unreadable") {
      this.pagesFailed.push(page);
      this.warnings.push({
        code: "PAGE_UNREADABLE",
        message: `หน้าที่ ${page} ตัวหนังสือไม่ชัดเจนหรือไม่สามารถอ่านได้`,
        page,
      });
    }

    const text = result.blocks
      .map((b) => (b.type === "diagram" ? `[แผนภาพ: ${b.text}]` : b.text))
      .join("\n\n");
    this.pages.push({ page, text });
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
    .set({ status: "processing", updatedAt: new Date() })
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
    state.method = "vision_ocr";
    state.pagesTotal = files.length;
    await updateProgress("normalizing_images", 20);

    const provider = getExtractionProvider();
    for (const [i, file] of files.entries()) {
      throwIfAborted(signal);
      const page = i + 1;

      const normalized = await normalizeImage(await storage.getFile(file.storageKey));
      await storage.saveFile(file.storageKey, normalized.buffer);

      await updateProgress("ocr", Math.round(20 + (60 * page) / files.length), {
        page,
        pagesTotal: files.length,
      });
      await state.ocrPage(provider, page, normalized.buffer, languageHint, signal);
    }
  } else if (source.kind === "txt") {
    await updateProgress("extracting_text", 40);
    const decoded = decodeText(await storage.getFile(files[0].storageKey));
    state.pages.push({ page: 1, text: decoded.text });
  } else if (source.kind === "docx") {
    await updateProgress("extracting_text", 40);
    const fileBytes = await storage.getFile(files[0].storageKey);
    const docx = await runInSandbox(jobId, 60_000, () => extractDocxText(fileBytes));
    state.warnings.push(...docx.warnings);
    state.pages.push({ page: 1, text: docx.text });
  } else if (source.kind === "pdf") {
    await extractPdf(jobId, files[0].storageKey, state, languageHint, updateProgress, signal);
  }

  await updateProgress("chunking", 85);

  const fullText = state.pages
    .map((p) => p.text)
    .join("\n\n")
    .trim();
  if (fullText.length < MIN_USABLE_CHARS) {
    if (source.kind === "images" && state.quality === "unreadable") {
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

  const isPartial =
    state.pagesFailed.length > 0 || state.warnings.length > 0 || state.quality === "poor";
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
          pagesFailed: state.pagesFailed,
          warnings: state.warnings,
        },
        error: null,
        updatedAt: new Date(),
      })
      .where(eq(schema.sources.id, sourceId));
  });

  return { sourceId };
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
  const pdf = await runInSandbox(jobId, 60_000, () => parsePdfText(fileBytes, env.MAX_PDF_PAGES));
  state.pagesTotal = pdf.totalPageCount;
  state.method = pdf.isAllImageOnly ? "vision_ocr" : pdf.isHybrid ? "hybrid" : "direct_text";

  if (state.method === "direct_text") {
    state.warnings.push({
      code: "EMBEDDED_IMAGES_NOT_ANALYZED",
      message: "รูปภาพที่ฝังอยู่ในเอกสาร PDF ไม่ได้ถูกนำมาวิเคราะห์",
      page: null,
    });
    for (const p of pdf.pages) {
      state.pages.push({ page: p.pageNumber, text: p.text });
    }
    return;
  }

  // Vision OCR or hybrid: text-layer pages are used as-is (hybrid only); image-only pages are
  // rendered and OCR'd, up to OCR_PAGE_CAP.
  const provider = getExtractionProvider();
  const filePath = storage.getFilePath(storageKey);
  let skippedByCap = false;

  await runInSandbox(jobId, 180_000, async (tempDir) => {
    for (const pdfPage of pdf.pages) {
      throwIfAborted(signal);
      const page = pdfPage.pageNumber;

      if (state.method === "hybrid" && !pdfPage.isImageOnly) {
        state.pages.push({ page, text: pdfPage.text });
        continue;
      }
      if (page > env.OCR_PAGE_CAP) {
        skippedByCap = true;
        continue;
      }

      await updateProgress("ocr", Math.round(30 + (50 * page) / pdf.totalPageCount), {
        page,
        pagesTotal: pdf.totalPageCount,
      });

      let image: Uint8Array;
      try {
        image = await renderPdfPageToJpeg(filePath, page, tempDir);
      } catch {
        state.failPage(page);
        continue;
      }
      await state.ocrPage(provider, page, image, languageHint, signal);
    }
  });

  if (skippedByCap) {
    state.warnings.push({
      code: "OCR_PAGE_CAP",
      message: `ระบบวิเคราะห์หน้าเอกสารถึงหน้าที่ ${env.OCR_PAGE_CAP} หน้าถัดไปถูกข้าม`,
      page: env.OCR_PAGE_CAP + 1,
    });
  }
}
