import type { TSchema } from "@sinclair/typebox";
import { Value } from "@sinclair/typebox/value";

/**
 * Pulls the JSON object out of raw model output: drops `<think>` reasoning spans,
 * unwraps a markdown code fence, and trims anything outside the outermost braces.
 */
export function extractJsonText(raw: string): string {
  let text = raw.replace(/<think>[\s\S]*?<\/think>/gi, "").trim();

  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/);
  if (fenced) {
    text = fenced[1].trim();
  }

  const first = text.indexOf("{");
  const last = text.lastIndexOf("}");
  return first !== -1 && last > first ? text.substring(first, last + 1) : text;
}

/** Lists schema violations as `path: message` strings (empty when the value is valid). */
export function schemaErrors(schema: TSchema, value: unknown): string[] {
  return [...Value.Errors(schema, value)].map((e) => `${e.path}: ${e.message}`);
}

/** Exponential backoff with jitter: ~2s, ~4s, ... for attempt 1, 2, ... */
export function backoffMs(attempt: number): number {
  return 1000 * 2 ** attempt + Math.random() * 500;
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
