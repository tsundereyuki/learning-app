import { t } from "elysia";
import { AppError } from "../lib/errors.ts";

/** Path parameter for a single resource. Unknown IDs resolve to 404 in the services. */
export const idParams = t.Object({ id: t.String({ minLength: 1, maxLength: 64 }) });

/** Cursor pagination. Services clamp `limit` to their own maximum page size. */
export const paginationQuery = {
  limit: t.Optional(t.Numeric({ minimum: 1, multipleOf: 1 })),
  cursor: t.Optional(t.String({ minLength: 1, maxLength: 64 })),
};

/** A query-string boolean; only the literal strings "true" and "false" are accepted. */
export const queryBoolean = t.Optional(t.Union([t.Literal("true"), t.Literal("false")]));

export function parseQueryBoolean(value: "true" | "false" | undefined): boolean | undefined {
  return value === undefined ? undefined : value === "true";
}

export const levelSchema = t.Union([
  t.Literal("primary"),
  t.Literal("lower_secondary"),
  t.Literal("upper_secondary"),
  t.Literal("university"),
  t.Literal("general"),
]);

export const levelOrAutoSchema = t.Union([...levelSchema.anyOf, t.Literal("auto")]);

export const contentLanguageSchema = t.Union([t.Literal("auto"), t.Literal("th"), t.Literal("en")]);

/** Reads and checks the Idempotency-Key header; the idempotency service validates its format. */
export function requireIdempotencyKey(request: Request): string {
  const key = request.headers.get("idempotency-key")?.trim();
  if (!key) {
    throw new AppError("VALIDATION_ERROR", {
      message: "Idempotency-Key header is required",
      details: { fields: [{ path: "header/idempotency-key", message: "Required" }] },
    });
  }
  return key;
}
