import i18n from "@/i18n";
import { haptics } from "@/lib/haptics";
import type { PreparedFile } from "@/lib/imageUtils";
import * as DocumentPicker from "expo-document-picker";
import * as ImagePicker from "expo-image-picker";
import { useCallback, useState } from "react";
import type { UploadLimits } from "./useUploadLimits";
import { bytesToMb } from "./useUploadLimits";

export const DOCUMENT_MIME_TYPES = {
  pdf: "application/pdf",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  txt: "text/plain",
} as const;

export type DocumentKind = keyof typeof DOCUMENT_MIME_TYPES;

export interface SelectedDocument {
  uri: string;
  name: string;
  mime: string;
  kind: DocumentKind;
  sizeBytes: number;
}

/** Work out the document kind from the picker's MIME type, falling back to the extension. */
export function detectDocumentKind(name: string, mimeType?: string | null): DocumentKind | null {
  const mime = mimeType?.toLowerCase();
  for (const [kind, value] of Object.entries(DOCUMENT_MIME_TYPES)) {
    if (mime === value) return kind as DocumentKind;
  }
  const extension = name.split(".").pop()?.toLowerCase();
  if (extension === "pdf" || extension === "docx" || extension === "txt") return extension;
  return null;
}

export function documentToUploadFile(document: SelectedDocument): PreparedFile {
  return {
    filename: document.name,
    uri: document.uri,
    mime: document.mime,
    sizeBytes: document.sizeBytes,
  };
}

/**
 * Picks either a set of photos from the library or one document file (never
 * both, matching what a source can hold) and validates them against the
 * server limits before anything is uploaded.
 */
export function useImportSelection(limits: UploadLimits) {
  const [images, setImages] = useState<string[]>([]);
  const [document, setDocument] = useState<SelectedDocument | null>(null);
  const [problem, setProblem] = useState<string | null>(null);

  const remainingImages = Math.max(0, limits.maxImages - images.length);

  const pickImages = useCallback(async () => {
    setProblem(null);
    if (document) {
      setProblem(i18n.t("import.mutuallyExclusiveDocument"));
      return;
    }
    if (remainingImages <= 0) {
      setProblem(i18n.t("import.tooManyImages", { max: limits.maxImages }));
      return;
    }
    haptics.light();
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsMultipleSelection: true,
        selectionLimit: remainingImages,
        orderedSelection: true,
        quality: 1,
      });
      if (result.canceled || !result.assets?.length) return;
      const fresh = result.assets.map((asset) => asset.uri).filter((uri) => !images.includes(uri));
      if (images.length + fresh.length > limits.maxImages) {
        setProblem(i18n.t("import.tooManyImages", { max: limits.maxImages }));
      }
      setImages([...images, ...fresh].slice(0, limits.maxImages));
    } catch {
      setProblem(i18n.t("import.pickerFailed"));
    }
  }, [document, images, remainingImages, limits.maxImages]);

  const pickDocument = useCallback(async () => {
    setProblem(null);
    if (images.length > 0) {
      setProblem(i18n.t("import.mutuallyExclusiveImages"));
      return;
    }
    haptics.light();
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: Object.values(DOCUMENT_MIME_TYPES),
        copyToCacheDirectory: true,
        multiple: false,
      });
      const asset = result.canceled ? undefined : result.assets?.[0];
      if (!asset) return;
      const name = asset.name || "document";
      const kind = detectDocumentKind(name, asset.mimeType);
      if (!kind) {
        setProblem(i18n.t("import.unsupportedFile"));
        return;
      }
      if (asset.size && asset.size > limits.maxDocumentBytes) {
        setProblem(i18n.t("import.fileTooBig", { maxMb: bytesToMb(limits.maxDocumentBytes) }));
        return;
      }
      setDocument({
        uri: asset.uri,
        name,
        kind,
        mime: DOCUMENT_MIME_TYPES[kind],
        sizeBytes: asset.size ?? 0,
      });
    } catch {
      setProblem(i18n.t("import.pickerFailed"));
    }
  }, [images.length, limits.maxDocumentBytes]);

  const removeImage = useCallback((uri: string) => {
    haptics.light();
    setProblem(null);
    setImages((previous) => previous.filter((item) => item !== uri));
  }, []);

  const removeDocument = useCallback(() => {
    haptics.light();
    setProblem(null);
    setDocument(null);
  }, []);

  return {
    images,
    document,
    problem,
    remainingImages,
    hasSelection: images.length > 0 || document !== null,
    pickImages,
    pickDocument,
    removeImage,
    removeDocument,
  };
}
