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
  const token = await getClerkInstance().session?.getToken();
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

  const { status, data } = error.response;
  const body = (data as { error?: unknown; message?: unknown } | null | undefined) ?? undefined;

  if (isErrorBody(body?.error)) {
    return ApiError.fromErrorBody(body.error, status);
  }

  return new ApiError({
    status,
    code: "INTERNAL_ERROR",
    message:
      (typeof body?.message === "string" && body.message) || error.message || "Unknown error",
    retryable: status >= 500,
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
