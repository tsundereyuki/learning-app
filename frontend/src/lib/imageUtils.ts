import { File } from "expo-file-system";
import { type ImageResult, SaveFormat, manipulateAsync } from "expo-image-manipulator";

export interface PreparedFile {
  filename: string;
  /** `file://` URI of the prepared image, ready to be appended to FormData */
  uri: string;
  mime: string;
  sizeBytes: number;
}

/** Contract 3.6 / Section 9.3: long edge <= 2048 px, JPEG quality ~0.85 */
const MAX_LONG_EDGE = 2048;
const JPEG_QUALITY = 0.85;
/** Lower qualities tried, in order, when the image is still over `maxBytes`. */
const FALLBACK_QUALITIES = [0.6, 0.4, 0.25];

function fileSize(uri: string): number {
  try {
    return new File(uri).size ?? 0;
  } catch {
    return 0;
  }
}

function encodeJpeg(
  uri: string,
  quality: number,
  actions: Parameters<typeof manipulateAsync>[1] = [],
) {
  return manipulateAsync(uri, actions, { compress: quality, format: SaveFormat.JPEG });
}

/**
 * Convert any picked image (including HEIC) to JPEG, resize so the long edge is
 * <= 2048 px and compress to ~0.85 quality.
 *
 * The result stays on disk as a `file://` URI: the upload helper appends it to
 * FormData as `{ uri, name, type }`, which is what React Native's FormData
 * expects. Nothing is stripped manually (the backend removes EXIF).
 *
 * When `maxBytes` is given and the result is still too large, the resized image
 * is re-encoded at lower qualities before giving up.
 */
export async function prepareImageForUpload(uri: string, maxBytes?: number): Promise<PreparedFile> {
  const filename = `photo_${Date.now()}_${Math.random().toString(36).slice(2, 8)}.jpg`;

  try {
    let base: ImageResult = await encodeJpeg(uri, JPEG_QUALITY);

    const longEdge = Math.max(base.width, base.height);
    if (longEdge > MAX_LONG_EDGE) {
      const scale = MAX_LONG_EDGE / longEdge;
      base = await encodeJpeg(base.uri, JPEG_QUALITY, [
        {
          resize: {
            width: Math.round(base.width * scale),
            height: Math.round(base.height * scale),
          },
        },
      ]);
    }

    let result = base;
    let sizeBytes = fileSize(result.uri);

    // Still too large: re-encode the resized image (not the previous attempt,
    // which would compound JPEG artifacts) at a lower quality.
    if (maxBytes && sizeBytes > maxBytes) {
      for (const quality of FALLBACK_QUALITIES) {
        result = await encodeJpeg(base.uri, quality);
        sizeBytes = fileSize(result.uri);
        if (sizeBytes <= maxBytes) break;
      }
    }

    return { filename, uri: result.uri, mime: "image/jpeg", sizeBytes };
  } catch (err) {
    console.error("Failed to prepare image:", err);
    throw new Error("Failed to process image");
  }
}

export async function prepareImagesForUpload(
  uris: string[],
  maxBytes?: number,
): Promise<PreparedFile[]> {
  return Promise.all(uris.map((uri) => prepareImageForUpload(uri, maxBytes)));
}
