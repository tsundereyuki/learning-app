import mammoth from "mammoth";
import { AppError } from "../lib/errors.ts";
import { normalizeNewlines } from "./txt.ts";

export interface DocxExtractionResult {
  text: string;
  hasEmbeddedImages: boolean;
  warnings: { code: string; message: string; page: number | null }[];
}

export async function extractDocxText(docxBuffer: Uint8Array): Promise<DocxExtractionResult> {
  const warnings: { code: string; message: string; page: number | null }[] = [];

  // Embedded pictures live under word/media/ in the zip. Entry names appear in local headers
  // throughout the file and in the central directory at the end, so scan the whole archive.
  const hasEmbeddedImages = Buffer.from(
    docxBuffer.buffer,
    docxBuffer.byteOffset,
    docxBuffer.byteLength,
  ).includes("word/media/");

  if (hasEmbeddedImages) {
    warnings.push({
      code: "EMBEDDED_IMAGES_NOT_ANALYZED",
      message: "รูปภาพที่ฝังอยู่ในเอกสาร DOCX จะไม่ถูกนำมาวิเคราะห์",
      page: null,
    });
  }

  try {
    const result = await mammoth.extractRawText({
      buffer: Buffer.from(docxBuffer),
    });

    return {
      text: normalizeNewlines(result.value || ""),
      hasEmbeddedImages,
      warnings,
    };
  } catch (err: any) {
    throw new AppError("FILE_CORRUPT", {
      message: `Failed to parse DOCX document: ${err.message}`,
    });
  }
}
