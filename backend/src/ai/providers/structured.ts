import { AppError } from "../../lib/errors.ts";
import { buildJsonSystemPrompt, buildRepairPrompt, validateModelJson } from "./shared.ts";
import type { GenerationRequest } from "./types.ts";

export interface ChatTurn {
  role: "user" | "assistant";
  content: string;
}

export interface CompletionOutput {
  text: string;
  /** True when the model stopped because it hit the output token limit. */
  truncated?: boolean;
  usage?: Record<string, any>;
}

/** One model round-trip: system prompt plus conversation turns in, raw text out. */
export type CompleteFn = (
  system: string,
  turns: ChatTurn[],
  signal: AbortSignal,
) => Promise<CompletionOutput>;

/**
 * Runs a JSON generation request against a provider-specific `complete` function. The output is
 * parsed, lightly repaired, coerced to the schema and validated; when that fails the model gets
 * exactly one follow-up turn listing the problems. Throws AI_OUTPUT_INVALID if the second reply
 * is still unusable.
 */
export async function generateStructured<T>(
  req: GenerationRequest,
  signal: AbortSignal,
  label: string,
  complete: CompleteFn,
): Promise<{ data: T; raw: string; usage?: Record<string, any> }> {
  const system = buildJsonSystemPrompt(req);
  const turns: ChatTurn[] = [{ role: "user", content: req.user }];

  const first = await complete(system, turns, signal);
  const firstCheck = validateModelJson<T>(req.schema, first.text);
  if (firstCheck.ok) return { data: firstCheck.data, raw: first.text, usage: first.usage };

  if (signal.aborted) {
    throw new AppError("AI_TIMEOUT", { message: `${label} generation was canceled` });
  }

  const problems = [...firstCheck.errors];
  if (first.truncated) problems.unshift("The reply was cut off at the output token limit.");
  if (!first.text.trim()) problems.unshift("The reply was empty.");

  const second = await complete(
    system,
    [
      ...turns,
      { role: "assistant", content: first.text.slice(0, 12_000) || "(empty)" },
      { role: "user", content: buildRepairPrompt(problems) },
    ],
    signal,
  );
  const secondCheck = validateModelJson<T>(req.schema, second.text);
  if (secondCheck.ok) {
    return { data: secondCheck.data, raw: second.text, usage: second.usage ?? first.usage };
  }

  throw new AppError("AI_OUTPUT_INVALID", {
    message: `${label} output did not match the ${req.schemaName} schema after one repair attempt`,
    details: { errors: secondCheck.errors.slice(0, 10), truncated: Boolean(second.truncated) },
  });
}
