import i18n from "@/i18n";
import { normalizeDisplayNames } from "@/lib/displayNames";
import { generateUuid } from "@/lib/uuid";
import { getClerkInstance } from "@clerk/expo";
import axios, { type AxiosError, type AxiosInstance, type InternalAxiosRequestConfig } from "axios";
import Constants from "expo-constants";
import { resolveApiBaseUrl } from "./baseUrl";
import { ApiError } from "./errors";
import type { ErrorBody } from "./types";

/** Legacy manifest fields that are not part of expo-constants' public types. */
type LegacyConstants = {
  manifest2?: { extra?: { expoClient?: { hostUri?: string } } };
  manifest?: { debuggerHost?: string };
};

const legacyConstants = Constants as unknown as LegacyConstants;
const expoHostUri =
  Constants.expoConfig?.hostUri ??
  legacyConstants.manifest2?.extra?.expoClient?.hostUri ??
  legacyConstants.manifest?.debuggerHost;

export const API_BASE_URL = resolveApiBaseUrl(
  process.env.EXPO_PUBLIC_API_URL || "http://127.0.0.1:3000",
  { isDevelopment: __DEV__, expoHostUri, useExpoProxy: true },
);

/**
 * Absolute URL of a source file. The endpoint requires the access token, so
 * it has to be paired with {@link authHeaders} (contract 3.5).
 */
export function sourceFileUrl(sourceId: string, index: number): string {
  return `${API_BASE_URL}/v1/sources/${encodeURIComponent(sourceId)}/files/${index}`;
}

/** Headers for endpoints that are loaded outside of the Axios client. */
export async function authHeaders(): Promise<Record<string, string>> {
  let token: string | null | undefined;
  try {
    token = await getClerkInstance().session?.getToken();
  } catch {
    // Clerk not loaded yet or the session could not be refreshed: send the
    // request without a token and let the backend answer 401.
    token = null;
  }
  return token ? { Authorization: `Bearer ${token}` } : {};
}

let onUnauthenticatedHandler: (() => void) | null = null;

/** Register the sign-out handler for 401 responses. Returns an unregister function. */
export function setOnUnauthenticated(handler: () => void): () => void {
  onUnauthenticatedHandler = handler;
  return () => {
    if (onUnauthenticatedHandler === handler) onUnauthenticatedHandler = null;
  };
}

export const apiClient: AxiosInstance = axios.create({
  baseURL: `${API_BASE_URL}/v1`,
  timeout: 20000,
  headers: {
    "Content-Type": "application/json",
  },
});

apiClient.interceptors.request.use(async (config: InternalAxiosRequestConfig) => {
  if (!config.headers.Authorization) {
    const { Authorization } = await authHeaders();
    if (Authorization) config.headers.Authorization = Authorization;
  }

  config.headers["Accept-Language"] = i18n.language === "en" ? "en" : "th";

  if (!config.headers["X-Request-Id"]) {
    config.headers["X-Request-Id"] = generateUuid();
  }

  return config;
});

function isErrorBody(value: unknown): value is ErrorBody {
  return (
    typeof value === "object" &&
    value !== null &&
    typeof (value as { code?: unknown }).code === "string"
  );
}

/** Fallback code for an error response without a contract error body. */
function codeForStatus(status: number): string {
  if (status === 401) return "UNAUTHENTICATED";
  if (status === 403) return "FORBIDDEN";
  if (status === 404) return "NOT_FOUND";
  if (status === 408) return "CLIENT_TIMEOUT";
  if (status === 413) return "FILE_TOO_LARGE";
  if (status === 415) return "UNSUPPORTED_MEDIA_TYPE";
  if (status === 422 || status === 400) return "VALIDATION_ERROR";
  if (status === 429) return "RATE_LIMITED";
  return "INTERNAL_ERROR";
}

function headerRequestId(headers: unknown): string | undefined {
  if (!headers || typeof headers !== "object") return undefined;
  const h = headers as { get?: (name: string) => unknown } & Record<string, unknown>;
  const value =
    (typeof h.get === "function" ? h.get("x-request-id") : undefined) ??
    h["x-request-id"] ??
    h["X-Request-Id"];
  return typeof value === "string" && value.length > 0 ? value : undefined;
}

/** Normalize every Axios failure into an {@link ApiError} (contract 3.2). */
function toApiError(error: AxiosError<unknown>): ApiError {
  if (axios.isCancel?.(error) || error.code === "ERR_CANCELED") {
    return ApiError.canceledError();
  }

  if (!error.response) {
    if (
      error.code === "ECONNABORTED" ||
      error.code === "ETIMEDOUT" ||
      /timeout/i.test(error.message)
    ) {
      return ApiError.timeoutError();
    }
    return ApiError.networkError();
  }

  const { status, data, headers } = error.response;
  const body =
    data && typeof data === "object" ? (data as { error?: unknown; message?: unknown }) : undefined;
  const requestId = headerRequestId(headers);

  if (isErrorBody(body?.error)) {
    const apiError = ApiError.fromErrorBody(body.error, status);
    if (apiError.requestId || !requestId) return apiError;
    return ApiError.fromErrorBody({ ...body.error, requestId }, status);
  }

  // Non-contract body (proxy error page, plain text, empty body).
  return new ApiError({
    status,
    code: codeForStatus(status),
    message:
      (typeof body?.message === "string" && body.message) || error.message || "Unknown error",
    retryable: status >= 500 || status === 408 || status === 429,
    requestId,
  });
}

apiClient.interceptors.response.use(
  (response) => {
    response.data = normalizeDisplayNames(response.data);
    return response;
  },
  (error: AxiosError<unknown>) => {
    if (error.response?.status === 401) onUnauthenticatedHandler?.();
    return Promise.reject(toApiError(error));
  },
);
