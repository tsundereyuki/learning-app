import type { TSchema } from "@sinclair/typebox";
import { Value } from "@sinclair/typebox/value";
import { AppError } from "../../lib/errors.ts";
import type { GenerationRequest } from "./types.ts";

/**
 * Pulls the JSON object out of raw model output: drops `<think>` reasoning spans (including an
 * unterminated one), unwraps a markdown code fence, and trims anything outside the outermost
 * braces.
 */
export function extractJsonText(raw: string): string {
  let text = raw
    .replace(/^﻿/, "")
    .replace(/<think>[\s\S]*?<\/think>/gi, "")
    .replace(/^[\s\S]*?<\/think>/i, "")
    .trim();

  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced) {
    text = fenced[1].trim();
  } else {
    // An unterminated fence (truncated output): drop the opening marker.
    text = text.replace(/^```(?:json)?\s*/i, "");
  }

  const first = text.indexOf("{");
  const last = text.lastIndexOf("}");
  return first !== -1 && last > first ? text.substring(first, last + 1) : text;
}

/**
 * Applies cheap, safe repairs for the mistakes models make most often in JSON output:
 * typographic quotes around keys/strings, trailing commas, and raw control characters inside
 * strings. Returns the input unchanged when nothing applies.
 */
export function repairJsonText(text: string): string {
  let out = "";
  let inString = false;
  let curly = false;
  let escaped = false;
  for (const ch of text) {
    if (inString) {
      if (escaped) {
        escaped = false;
        out += ch;
      } else if (ch === "\\") {
        escaped = true;
        out += ch;
      } else if (curly ? ch === "\u201C" || ch === "\u201D" : ch === '"') {
        inString = false;
        out += '"';
      } else if (ch === '"') {
        // A straight quote inside a string delimited by curly quotes.
        out += '\\"';
      } else if (ch === "\n") {
        out += "\\n";
      } else if (ch === "\r") {
        out += "\\r";
      } else if (ch === "\t") {
        out += "\\t";
      } else if (ch >= " ") {
        out += ch;
      }
      // Other control characters are invalid in JSON strings and are dropped.
      continue;
    }
    if (ch === '"' || ch === "\u201C" || ch === "\u201D") {
      inString = true;
      curly = ch !== '"';
      out += '"';
    } else {
      out += ch;
    }
  }
  // Trailing commas before a closing bracket or brace.
  return out.replace(/,(\s*[}\]])/g, "$1");
}

/** Parses model output as JSON, retrying once with {@link repairJsonText}. Throws on failure. */
export function parseModelJson(raw: string): unknown {
  const text = extractJsonText(raw);
  try {
    return JSON.parse(text);
  } catch (firstError) {
    const repaired = repairJsonText(text);
    if (repaired !== text) {
      try {
        return JSON.parse(repaired);
      } catch {
        // Report the original parse error below.
      }
    }
    throw firstError;
  }
}

/** Lists schema violations as `path: message` strings (empty when the value is valid). */
export function schemaErrors(schema: TSchema, value: unknown): string[] {
  return [...Value.Errors(schema, value)].map((e) => `${e.path || "/"}: ${e.message}`);
}

/**
 * Normalizes a parsed value toward the schema without inventing content: removes unknown keys,
 * fills declared defaults (e.g. empty `sourceRefs`), and converts primitive types where it is
 * lossless (e.g. "3" to 3). Returns the coerced value when it then validates, otherwise null.
 */
export function coerceToSchema<T>(schema: TSchema, value: unknown): T | null {
  if (Value.Check(schema, value)) return value as T;
  try {
    let candidate: unknown = Value.Clone(value);
    candidate = Value.Clean(schema, candidate);
    candidate = Value.Default(schema, candidate);
    candidate = Value.Convert(schema, candidate);
    return Value.Check(schema, candidate) ? (candidate as T) : null;
  } catch {
    return null;
  }
}

export type JsonValidation<T> =
  | { ok: true; data: T }
  | { ok: false; reason: "parse" | "schema"; errors: string[] };

/** Parses raw model text and validates it against the schema, with light repair and coercion. */
export function validateModelJson<T>(schema: TSchema, raw: string): JsonValidation<T> {
  let parsed: unknown;
  try {
    parsed = parseModelJson(raw);
  } catch (err) {
    return {
      ok: false,
      reason: "parse",
      errors: [err instanceof Error ? err.message : "Output is not valid JSON"],
    };
  }
  const data = coerceToSchema<T>(schema, parsed);
  if (data !== null) return { ok: true, data };
  return { ok: false, reason: "schema", errors: schemaErrors(schema, parsed).slice(0, 20) };
}

/** Serializes a TypeBox schema compactly for inclusion in a prompt. */
export function describeSchema(schema: TSchema): string {
  return JSON.stringify(schema, (key, value) => (key === "default" ? undefined : value));
}

/** System prompt with an explicit JSON output contract appended, shared by every provider. */
export function buildJsonSystemPrompt(req: GenerationRequest): string {
  return `${req.system}

JSON OUTPUT CONTRACT
Return exactly one JSON object named ${req.schemaName} that validates against this JSON Schema:
${describeSchema(req.schema)}
- Output the JSON object only: no markdown fences, no comments, no text before or after it.
- Include every required key. Use null or [] when a value does not apply; never invent keys.
- Write all human-readable text as plain prose. Do not use emojis or decorative symbols.`;
}

/**
 * Follow-up instruction asking a model to correct its own invalid JSON. Pass `previous` when the
 * earlier reply is not already in the conversation.
 */
export function buildRepairPrompt(errors: string[], previous?: string): string {
  const quoted =
    previous === undefined
      ? ""
      : `\nPrevious reply (may be truncated):\n${previous.slice(0, 12_000)}\n`;
  return `Your previous reply was not valid for the required JSON Schema.
Problems found:
${errors.map((e) => `- ${e}`).join("\n")}
${quoted}
Return the complete, corrected JSON object only. Keep the same language and meaning, follow the schema exactly, and be more concise if the reply was cut off.`;
}

/** Exponential backoff with jitter: ~2s, ~4s, ... for attempt 1, 2, ... */
export function backoffMs(attempt: number): number {
  return 1000 * 2 ** attempt + Math.random() * 500;
}

/** Longest server-requested Retry-After we are willing to honor inside a single job. */
export const MAX_RETRY_AFTER_MS = 20_000;

/** Parses a Retry-After header (delta-seconds or HTTP date); null when absent or unparseable. */
export function retryAfterMs(header: string | null): number | null {
  if (!header) return null;
  const seconds = Number(header);
  if (Number.isFinite(seconds)) return Math.min(MAX_RETRY_AFTER_MS, Math.max(0, seconds * 1000));
  const date = Date.parse(header);
  return Number.isNaN(date) ? null : Math.min(MAX_RETRY_AFTER_MS, Math.max(0, date - Date.now()));
}

/** Sleeps for `ms`, rejecting with the signal's reason as soon as it aborts. */
export function sleepWithSignal(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise<void>((resolve, reject) => {
    if (signal.aborted) {
      reject(signal.reason);
      return;
    }
    const onAbort = () => {
      clearTimeout(timer);
      reject(signal.reason);
    };
    const timer = setTimeout(() => {
      signal.removeEventListener("abort", onAbort);
      resolve();
    }, ms);
    signal.addEventListener("abort", onAbort, { once: true });
  });
}

export function isAbortLike(err: unknown): boolean {
  const name = (err as { name?: unknown } | null)?.name;
  return name === "AbortError" || name === "TimeoutError";
}

const RETRYABLE_STATUSES = new Set([408, 429, 500, 502, 503, 504]);
const SAFETY_PATTERN = /safety|content[\s_-]?filter|content policy|blocked/i;

export interface PostJsonOptions {
  url: string;
  apiKey: string;
  body: unknown;
  /** Caller signal (job cancellation). */
  signal: AbortSignal;
  /** Deadline for each individual HTTP attempt. */
  timeoutMs: number;
  /** Human-readable provider name for error messages. */
  label: string;
  maxRetries?: number;
}

/**
 * POSTs JSON to an OpenAI-style endpoint and returns the parsed response body. Retries 408/429/5xx
 * and network failures with backoff (honoring Retry-After), and maps every failure to an AppError:
 * AI_TIMEOUT (deadline or cancellation), AI_NOT_CONFIGURED (rejected credentials),
 * AI_CONTENT_BLOCKED (safety refusal), AI_OUTPUT_INVALID (non-JSON body) or
 * AI_PROVIDER_UNAVAILABLE.
 */
export async function postJson(options: PostJsonOptions): Promise<unknown> {
  const { url, apiKey, signal, timeoutMs, label } = options;
  const maxRetries = options.maxRetries ?? 2;
  const body = JSON.stringify(options.body);
  const timeoutError = () =>
    new AppError("AI_TIMEOUT", { message: `${label} request timed out or was canceled` });

  for (let attempt = 0; ; attempt++) {
    if (signal.aborted) throw timeoutError();
    const attemptSignal = AbortSignal.any([signal, AbortSignal.timeout(timeoutMs)]);
    const canRetry = attempt < maxRetries;

    let response: Response;
    try {
      response = await fetch(url, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body,
        signal: attemptSignal,
      });
    } catch (err) {
      if (attemptSignal.aborted || isAbortLike(err)) throw timeoutError();
      if (!canRetry) {
        throw new AppError("AI_PROVIDER_UNAVAILABLE", {
          message: `${label} network request failed`,
        });
      }
      await sleepOrTimeout(backoffMs(attempt + 1), signal, timeoutError);
      continue;
    }

    if (RETRYABLE_STATUSES.has(response.status)) {
      await response.body?.cancel().catch(() => {});
      if (canRetry) {
        const wait = retryAfterMs(response.headers.get("retry-after")) ?? backoffMs(attempt + 1);
        await sleepOrTimeout(wait, signal, timeoutError);
        continue;
      }
      throw new AppError("AI_PROVIDER_UNAVAILABLE", {
        message:
          response.status === 429
            ? `${label} rate limit exceeded`
            : `${label} failed with status ${response.status}`,
        details: { status: response.status },
      });
    }

    if (!response.ok) {
      const text = await response.text().catch(() => "");
      if (response.status === 401 || response.status === 403) {
        throw new AppError("AI_NOT_CONFIGURED", {
          message: `${label} rejected the configured credentials`,
          details: { status: response.status },
        });
      }
      if (response.status === 400 && SAFETY_PATTERN.test(text)) {
        throw new AppError("AI_CONTENT_BLOCKED", { message: `${label} safety filter triggered` });
      }
      throw new AppError("AI_PROVIDER_UNAVAILABLE", {
        message: `${label} failed with status ${response.status}`,
        details: { status: response.status },
      });
    }

    try {
      return await response.json();
    } catch (err) {
      if (attemptSignal.aborted || isAbortLike(err)) throw timeoutError();
      throw new AppError("AI_OUTPUT_INVALID", { message: `${label} returned a non-JSON body` });
    }
  }
}

async function sleepOrTimeout(
  ms: number,
  signal: AbortSignal,
  timeoutError: () => AppError,
): Promise<void> {
  try {
    await sleepWithSignal(ms, signal);
  } catch {
    throw timeoutError();
  }
}

/** Reads `choices[0]` from an OpenAI-style chat completion body. */
export function firstChoice(body: unknown): {
  content: string;
  finishReason: string | null;
} {
  const choice = (body as { choices?: unknown[] } | null)?.choices?.[0] as
    | { message?: { content?: unknown }; finish_reason?: unknown }
    | undefined;
  const content = choice?.message?.content;
  return {
    content: typeof content === "string" ? content : "",
    finishReason: typeof choice?.finish_reason === "string" ? choice.finish_reason : null,
  };
}
