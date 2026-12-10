import i18n from "@/i18n";
import type { ErrorBody } from "./types";

interface ApiErrorParams {
  status: number;
  code: string;
  message: string;
  retryable: boolean;
  requestId?: string;
  details?: Record<string, unknown> | null;
}

/**
 * Message for an error code: the `errors.<code>` translation when it exists,
 * otherwise the raw message, otherwise the generic fallback.
 */
function localizeCode(code: string, message: string | undefined): string {
  const key = `errors.${code}`;
  if (i18n.exists(key)) return i18n.t(key);
  return message || i18n.t("errors.GENERIC_FALLBACK");
}

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly retryable: boolean;
  readonly requestId?: string;
  readonly details?: Record<string, unknown> | null;

  constructor(params: ApiErrorParams) {
    super(params.message);
    this.name = "ApiError";
    this.status = params.status;
    this.code = params.code;
    this.retryable = params.retryable;
    this.requestId = params.requestId;
    this.details = params.details;
  }

  static fromErrorBody(errorBody: ErrorBody, status = 400): ApiError {
    return new ApiError({
      status,
      code: errorBody.code,
      message: typeof errorBody.message === "string" ? errorBody.message : "",
      // Tolerate bodies that omit the flag: server errors are retryable.
      retryable: typeof errorBody.retryable === "boolean" ? errorBody.retryable : status >= 500,
      requestId: errorBody.requestId,
      details: errorBody.details,
    });
  }

  static networkError(): ApiError {
    return new ApiError({
      status: 0,
      code: "NETWORK_ERROR",
      message: "Network request failed",
      retryable: true,
    });
  }

  static timeoutError(): ApiError {
    return new ApiError({
      status: 408,
      code: "CLIENT_TIMEOUT",
      message: "Client request timed out",
      retryable: true,
    });
  }

  /** The caller aborted the request (AbortSignal); never retried. */
  static canceledError(): ApiError {
    return new ApiError({
      status: 0,
      code: "REQUEST_CANCELED",
      message: "Request was canceled",
      retryable: false,
    });
  }

  getLocalizedMessage(): string {
    return localizeCode(this.code, this.message);
  }
}

/**
 * Localize the error of a background job (contract 3.2: `Job.error` and
 * `Source.error` use the same shape as the error body).
 */
export function localizeErrorBody(errorBody: ErrorBody | null | undefined): string {
  if (!errorBody) return i18n.t("errors.GENERIC_FALLBACK");
  return localizeCode(errorBody.code, errorBody.message);
}

/**
 * Localize any error for the UI (contract 3.2 + i18n rules).
 *
 * - `ApiError`  -> the message of the `errors.<code>` namespace, the raw
 *                  server message is only used for an unmapped code.
 * - `Error`     -> its message (e.g. a local validation error).
 * - `string`    -> an i18n key (`errors.X`) is translated; any other string
 *                  falls back to the generic message.
 * - anything else -> the generic fallback.
 */
export function localizeError(error: unknown): string {
  if (error instanceof ApiError) return error.getLocalizedMessage();
  if (error instanceof Error) return error.message || i18n.t("errors.GENERIC_FALLBACK");
  if (typeof error === "string" && error.length > 0 && i18n.exists(error)) return i18n.t(error);
  return i18n.t("errors.GENERIC_FALLBACK");
}
