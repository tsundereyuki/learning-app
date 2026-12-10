import type { PreparedFile } from "@/lib/imageUtils";
import { apiClient } from "../client";
import type { Job, PaginatedResult, Source, SourceChunk, SourceKind, SourceStatus } from "../types";

export interface CreateSourceParams {
  files: PreparedFile[];
  title?: string;
  language?: "th" | "en";
  idempotencyKey: string;
  onUploadProgress?: (progressEvent: { loaded: number; total?: number }) => void;
  signal?: AbortSignal;
}

export async function createSource(
  params: CreateSourceParams,
): Promise<{ source: Source; job: Job }> {
  const { files, title, language, idempotencyKey, onUploadProgress, signal } = params;
  const formData = new FormData();

  for (const file of files) {
    // React Native's FormData expects `{ uri, name, type }` file parts.
    formData.append("files", {
      uri: file.uri,
      name: file.filename,
      type: file.mime,
    } as unknown as Blob);
  }
  if (title) formData.append("title", title);
  if (language) formData.append("language", language);

  const response = await apiClient.post<{ source: Source; job: Job }>("/sources", formData, {
    headers: {
      // Clear the client's JSON default so the runtime adds the multipart
      // boundary itself (contract Section 7).
      "Content-Type": undefined,
      "Idempotency-Key": idempotencyKey,
    },
    timeout: 180000,
    signal,
    onUploadProgress: onUploadProgress
      ? ({ loaded, total }) => onUploadProgress({ loaded, total })
      : undefined,
  });

  return response.data;
}

export async function getSources(params?: {
  status?: SourceStatus;
  kind?: SourceKind;
  q?: string;
  limit?: number;
  cursor?: string;
}): Promise<PaginatedResult<Source>> {
  const response = await apiClient.get<PaginatedResult<Source>>("/sources", {
    params,
  });
  return response.data;
}

export async function getSource(id: string): Promise<Source> {
  const response = await apiClient.get<Source>(`/sources/${encodeURIComponent(id)}`);
  return response.data;
}

export async function updateSource(id: string, params: { title: string }): Promise<Source> {
  const response = await apiClient.patch<Source>(`/sources/${encodeURIComponent(id)}`, params);
  return response.data;
}

export async function getSourceText(
  id: string,
  params?: { limit?: number; cursor?: string },
): Promise<PaginatedResult<SourceChunk>> {
  const response = await apiClient.get<PaginatedResult<SourceChunk>>(
    `/sources/${encodeURIComponent(id)}/text`,
    {
      params,
    },
  );
  return response.data;
}

export async function retrySource(id: string): Promise<{ source: Source; job: Job }> {
  const response = await apiClient.post<{ source: Source; job: Job }>(
    `/sources/${encodeURIComponent(id)}/retry`,
  );
  return response.data;
}

export async function deleteSource(id: string, keepMaterials = false): Promise<void> {
  await apiClient.delete(`/sources/${encodeURIComponent(id)}`, {
    params: { keepMaterials },
  });
}
