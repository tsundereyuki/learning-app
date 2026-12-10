import sharp from "sharp";
import { AppError } from "../lib/errors.ts";

export interface NormalizedImage {
  buffer: Uint8Array;
  mime: "image/jpeg";
  width: number;
  height: number;
}

const MAX_INPUT_PIXELS = 50_000_000;

/**
 * Prepares an uploaded image for OCR: decodes it (rejecting corrupt files and decompression
 * bombs), applies EXIF orientation, bounds the long edge, and re-encodes as JPEG without metadata.
 */
export async function normalizeImage(
  input: Uint8Array,
  maxLongEdge = 2048,
  quality = 85,
): Promise<NormalizedImage> {
  try {
    // Phone photos are often slightly malformed; only give up on real decode errors.
    const image = sharp(input, { failOn: "error" });
    const metadata = await image.metadata();

    if (!metadata.width || !metadata.height) {
      throw new AppError("FILE_CORRUPT", { message: "Cannot decode image dimensions" });
    }

    // Decompression bomb protection: cap total pixels.
    if (metadata.width * metadata.height > MAX_INPUT_PIXELS) {
      throw new AppError("FILE_TOO_LARGE", {
        message: "Image pixel dimensions exceed maximum allowed limit (50 MP)",
      });
    }

    // Auto-orient from EXIF, bound both edges (orientation-independent), and re-encode as JPEG,
    // which also strips the metadata.
    const { data, info } = await image
      .rotate()
      .resize({
        width: maxLongEdge,
        height: maxLongEdge,
        fit: "inside",
        withoutEnlargement: true,
      })
      .jpeg({ quality, mozjpeg: true })
      .toBuffer({ resolveWithObject: true });

    return {
      buffer: new Uint8Array(data),
      mime: "image/jpeg",
      width: info.width,
      height: info.height,
    };
  } catch (err: any) {
    if (err instanceof AppError) {
      throw err;
    }
    throw new AppError("FILE_CORRUPT", {
      message: `Failed to process image: ${err.message}`,
    });
  }
}
