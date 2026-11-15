import i18n from "@/i18n";
import { normalizeDisplayNames } from "@/lib/displayNames";
import { generateUuid } from "@/lib/uuid";
import { getClerkInstance } from "@clerk/expo";
import axios, { type AxiosError, type AxiosInstance, type InternalAxiosRequestConfig } from "axios";
import Constants from "expo-constants";
import { resolveApiBaseUrl } from "./baseUrl";
import { ApiError } from "./errors";

const expoHostUri =
  Constants.expoConfig?.hostUri ??
  (Constants as any).manifest2?.extra?.expoClient?.hostUri ??
  (Constants as any).manifest?.debuggerHost;

export const API_BASE_URL = resolveApiBaseUrl(
  process.env.EXPO_PUBLIC_API_URL || "http://127.0.0.1:3000",
  { isDevelopment: __DEV__, expoHostUri, useExpoProxy: true },
);

/**
 * Absolute URL of a source file. The endpoint requires the access token, so
 * it has to be paired with {@link authHeaders} (contract 3.5).
 */
export function sourceFileUrl(sourceId: string, index: number): string {
  return `${API_BASE_URL}/v1/sources/${sourceId}/files/${index}`;
}

/** Headers for endpoints that are loaded outside of the Axios client. */
export async function authHeaders(): Promise<Record<string, string>> {
  const token = await getClerkInstance().session?.getToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
}

let onUnauthenticatedHandler: (() => void) | null = null;

export function setOnUnauthenticated(handler: () => void) {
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
  const headers = await authHeaders();
  if (headers.Authorization && !config.headers.Authorization) {
    config.headers.Authorization = headers.Authorization;
  }

  const currentLang = i18n.language === "en" ? "en" : "th";
  config.headers["Accept-Language"] = currentLang;

  if (!config.headers["X-Request-Id"]) {
    config.headers["X-Request-Id"] = generateUuid();
  }

  return config;
});

apiClient.interceptors.response.use(
  (response) => {
    response.data = normalizeDisplayNames(response.data);
    return response;
  },
  async (error: AxiosError<any>) => {
    // Network error
    if (!error.response) {
      if (error.code === "ECONNABORTED" || error.message.includes("timeout")) {
        return Promise.reject(ApiError.timeoutError());
      }
      return Promise.reject(ApiError.networkError());
    }

    const status = error.response.status;
    const data = error.response.data;

    if (status === 401) onUnauthenticatedHandler?.();

    if (data?.error?.code) {
      return Promise.reject(ApiError.fromErrorBody(data.error, status));
    }

    return Promise.reject(
      new ApiError({
        status,
        code: "INTERNAL_ERROR",
        message: data?.message || error.message || "Unknown error",
        retryable: status >= 500,
      }),
    );
  },
);
