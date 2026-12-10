import { Elysia } from "elysia";
import { AppError, resolveErrorLanguage } from "../lib/errors.ts";
import { isValidUuid } from "../lib/ids.ts";
import { logger } from "../lib/logger.ts";
import { currentRequestId } from "./request-id.ts";

interface FieldError {
  path: string;
  message: string;
}

/** Reduces framework validation errors to path + message; never echoes values or schemas. */
function validationFields(error: unknown): FieldError[] {
  const all = (error as { all?: unknown })?.all;
  if (Array.isArray(all) && all.length > 0) {
    const seen = new Set<string>();
    const fields: FieldError[] = [];
    for (const entry of all as { path?: string; summary?: string; message?: string }[]) {
      const field = {
        path: entry.path || "/",
        message: entry.summary || entry.message || "Invalid value",
      };
      const key = `${field.path}:${field.message}`;
      if (seen.has(key)) continue;
      seen.add(key);
      fields.push(field);
      if (fields.length >= 20) break;
    }
    return fields;
  }
  return [{ path: "/", message: "Invalid value" }];
}

/** Maps framework errors that are the client's fault to AppErrors. */
function toAppError(code: string | number, error: unknown): AppError | null {
  if (error instanceof AppError) return error;
  switch (code) {
    case "VALIDATION":
      return new AppError("VALIDATION_ERROR", { details: { fields: validationFields(error) } });
    case "PARSE":
      return new AppError("VALIDATION_ERROR", {
        message: "Request body could not be parsed",
        httpStatus: 400,
      });
    case "INVALID_FILE_TYPE":
      return new AppError("UNSUPPORTED_MEDIA_TYPE");
    case "NOT_FOUND":
      return new AppError("NOT_FOUND", { message: "Route not found" });
    default:
      return null;
  }
}

export const errorsPlugin = new Elysia({ name: "errors-handler" }).onError(
  { as: "global" },
  ({ code, error, set, request }) => {
    const lang = resolveErrorLanguage(request.headers.get("accept-language"));
    // Prefer the validated ID the request-id plugin assigned over the raw client header.
    const header = request.headers.get("x-request-id");
    const requestId =
      currentRequestId(set.headers) ?? (header && isValidUuid(header) ? header : undefined);

    const appError = toAppError(code, error);
    if (appError) {
      if (appError.httpStatus >= 500) {
        logger.warn("Request failed", {
          requestId,
          method: request.method,
          route: new URL(request.url).pathname,
          code: appError.code,
          error: appError.message,
        });
      }
      set.status = appError.httpStatus;
      return appError.toResponse(lang, requestId);
    }

    logger.error("Unhandled error in request", {
      requestId,
      method: request.method,
      route: new URL(request.url).pathname,
      code,
      error: (error as Error | undefined)?.message,
      stack: (error as Error | undefined)?.stack,
    });

    set.status = 500;
    return new AppError("INTERNAL_ERROR").toResponse(lang, requestId);
  },
);
