import { readFile, readdir, rm } from "node:fs/promises";
import { join } from "node:path";
import { extractText, getDocumentProxy } from "unpdf";
import { AppError } from "../lib/errors.ts";

export interface PdfPageText {
  pageNumber: number;
  text: string;
  /** True when the page has no usable text layer and must be OCR'd. */
  isImageOnly: boolean;
  /** True when a text layer exists but is undecodable (e.g. legacy Thai font encodings). */
  isGarbled?: boolean;
}

export interface PdfExtractionResult {
  pages: PdfPageText[];
  totalPageCount: number;
  isAllImageOnly: boolean;
  isHybrid: boolean;
  hasTextLayer: boolean;
}

/** Pages with less extractable text than this are treated as scanned images. */
const MIN_TEXT_LAYER_CHARS = 25;
/** Share of suspicious characters above which a text layer is considered garbage. */
const GARBLED_RATIO = 0.3;

/** Collapses horizontal whitespace but keeps line and paragraph breaks for the chunker. */
export function normalizePdfText(text: string): string {
  return text
    .replace(/\r\n?/g, "\n")
    .replace(/[^\S\n]+/g, " ")
    .split("\n")
    .map((line) => line.trim())
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/**
 * Detects text layers that decode to junk: private-use glyph codes, replacement characters,
 * control characters, or Thai bytes mis-mapped to Latin-1 (common with legacy Thai fonts).
 */
export function looksGarbled(text: string): boolean {
  let visible = 0;
  let suspicious = 0;
  let thai = 0;
  let latin1 = 0;
  for (const ch of text) {
    const code = ch.codePointAt(0) ?? 0;
    if (/\s/.test(ch)) continue;
    visible++;
    if (code >= 0x0e00 && code <= 0x0e7f) thai++;
    else if (code >= 0xc0 && code <= 0xff) latin1++;
    else if ((code >= 0xe000 && code <= 0xf8ff) || code === 0xfffd || code < 0x20) suspicious++;
  }
  if (visible === 0) return false;
  if (suspicious / visible > GARBLED_RATIO) return true;
  return thai === 0 && latin1 / visible > GARBLED_RATIO;
}

export async function parsePdfText(
  pdfBuffer: Uint8Array,
  maxPages = 100,
): Promise<PdfExtractionResult> {
  let doc: Awaited<ReturnType<typeof getDocumentProxy>>;
  try {
    // pdf.js may transfer (detach) the buffer it is given; pass a copy so callers keep theirs.
    doc = await getDocumentProxy(new Uint8Array(pdfBuffer));
  } catch (err: any) {
    if (err?.name === "PasswordException" || /password/i.test(String(err?.message))) {
      throw new AppError("PDF_ENCRYPTED", { message: "PDF is password protected" });
    }
    throw new AppError("FILE_CORRUPT", { message: "Failed to parse PDF document" });
  }

  try {
    const totalPageCount = doc.numPages;
    if (totalPageCount < 1) {
      throw new AppError("FILE_CORRUPT", { message: "PDF has no pages" });
    }
    if (totalPageCount > maxPages) {
      throw new AppError("TOO_MANY_PAGES", {
        message: `PDF has ${totalPageCount} pages, exceeding limit of ${maxPages}`,
        details: { maxPages, totalPages: totalPageCount },
      });
    }

    // Extract every page in one pass (calling this per page re-parses the whole document).
    let pageTexts: string[];
    try {
      ({ text: pageTexts } = await extractText(doc, { mergePages: false }));
    } catch {
      // A broken text layer is not fatal: every page falls back to OCR.
      pageTexts = [];
    }

    const pages: PdfPageText[] = [];
    let imageOnlyCount = 0;
    for (let i = 1; i <= totalPageCount; i++) {
      const text = normalizePdfText(pageTexts[i - 1] || "");
      const visibleChars = text.replace(/\s+/g, "").length;
      const isGarbled = visibleChars >= MIN_TEXT_LAYER_CHARS && looksGarbled(text);
      const isImageOnly = visibleChars < MIN_TEXT_LAYER_CHARS || isGarbled;
      if (isImageOnly) imageOnlyCount++;
      pages.push({ pageNumber: i, text: isGarbled ? "" : text, isImageOnly, isGarbled });
    }

    const isAllImageOnly = imageOnlyCount === totalPageCount;
    return {
      pages,
      totalPageCount,
      isAllImageOnly,
      isHybrid: imageOnlyCount > 0 && !isAllImageOnly,
      hasTextLayer: imageOnlyCount < totalPageCount,
    };
  } finally {
    // Release pdf.js worker resources; `destroy` exists at runtime but not on every typed version.
    await (doc as unknown as { destroy?: () => Promise<void> }).destroy?.().catch(() => {});
  }
}

/**
 * Renders one PDF page to JPEG with poppler's `pdftoppm`. The process is killed when it exceeds
 * `timeoutMs` or when `signal` aborts.
 */
export async function renderPdfPageToJpeg(
  pdfPath: string,
  pageNumber: number,
  outputDir: string,
  dpi = 150,
  timeoutMs = 30_000,
  signal?: AbortSignal,
): Promise<Uint8Array> {
  const prefix = `page-${pageNumber}`;
  let proc: ReturnType<typeof Bun.spawn>;
  try {
    proc = Bun.spawn(
      [
        "pdftoppm",
        "-jpeg",
        "-r",
        dpi.toString(),
        "-f",
        pageNumber.toString(),
        "-l",
        pageNumber.toString(),
        pdfPath,
        join(outputDir, prefix),
      ],
      { stdin: "ignore", stdout: "ignore", stderr: "pipe" },
    );
  } catch {
    throw new AppError("EXTRACTION_FAILED", {
      message: "pdftoppm is not available to render scanned PDF pages",
      details: { tool: "pdftoppm" },
    });
  }

  const stderr = new Response(proc.stderr as ReadableStream).text().catch(() => "");
  let timer: ReturnType<typeof setTimeout> | undefined;
  let onAbort: (() => void) | undefined;
  const stopped = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      proc.kill();
      reject(new AppError("AI_TIMEOUT", { message: `Rendering page ${pageNumber} timed out` }));
    }, timeoutMs);
    if (signal) {
      onAbort = () => {
        proc.kill();
        reject(
          new AppError("AI_TIMEOUT", { message: `Rendering page ${pageNumber} was canceled` }),
        );
      };
      if (signal.aborted) onAbort();
      else signal.addEventListener("abort", onAbort, { once: true });
    }
  });

  let exitCode: number;
  try {
    exitCode = await Promise.race([proc.exited, stopped]);
  } finally {
    clearTimeout(timer);
    if (signal && onAbort) signal.removeEventListener("abort", onAbort);
  }

  const files = (await readdir(outputDir)).filter(
    (f) => f.startsWith(`${prefix}-`) && (f.endsWith(".jpg") || f.endsWith(".jpeg")),
  );
  if (exitCode !== 0 || files.length === 0) {
    const detail = (await stderr).trim().slice(0, 300);
    throw new AppError("EXTRACTION_FAILED", {
      message: `pdftoppm failed to render page ${pageNumber}${detail ? `: ${detail}` : ""}`,
      details: { page: pageNumber, exitCode },
    });
  }

  const renderedFile = join(outputDir, files[0]);
  try {
    return new Uint8Array(await readFile(renderedFile));
  } finally {
    await rm(renderedFile, { force: true });
  }
}
