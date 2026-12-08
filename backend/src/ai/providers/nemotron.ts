import { Value } from "@sinclair/typebox/value";
import { env } from "../../config/env.ts";
import { AppError } from "../../lib/errors.ts";
import { EXTRACTION_PROMPT_V1 } from "../prompts/extraction.v1.ts";
import { type ExtractionOutput, ExtractionSchema } from "../schemas/extraction.ts";
import { backoffMs, extractJsonText, sleepWithSignal } from "./shared.ts";
import type { ExtractionInput, ExtractionProvider } from "./types.ts";

const MAX_RETRIES = 2;

/** Vision-LLM page transcription through an OpenAI-compatible chat completions endpoint. */
export class NemotronExtractionProvider implements ExtractionProvider {
  private baseUrl: string;
  private apiKey: string;
  private model: string;
  private maxTokens: number;

  constructor(options?: {
    baseUrl?: string;
    apiKey?: string;
    model?: string;
    maxTokens?: number;
  }) {
    this.baseUrl = options?.baseUrl || env.NEMOTRON_BASE_URL || "";
    this.apiKey = options?.apiKey || env.NEMOTRON_API_KEY || "";
    this.model = options?.model || env.NEMOTRON_MODEL;
    this.maxTokens = options?.maxTokens || env.NEMOTRON_MAX_OUTPUT_TOKENS;
  }

  public async extractPage(
    input: ExtractionInput,
    opts: { signal: AbortSignal },
  ): Promise<ExtractionOutput> {
    if (!this.baseUrl || !this.apiKey) {
      const missing: string[] = [];
      if (!this.baseUrl) missing.push("NEMOTRON_BASE_URL");
      if (!this.apiKey) missing.push("NEMOTRON_API_KEY");
      throw new AppError("AI_NOT_CONFIGURED", {
        message: "Nemotron credentials are not configured",
        details: { missing },
      });
    }

    const dataUri = `data:${input.mime};base64,${Buffer.from(input.image).toString("base64")}`;
    const rawOutput = await this.complete(
      [
        { role: "system", content: EXTRACTION_PROMPT_V1 },
        {
          role: "user",
          content: [
            {
              type: "text",
              text: `Please transcribe this page (Page ${input.pageHint ?? 1}) according to the schema.`,
            },
            { type: "image_url", image_url: { url: dataUri } },
          ],
        },
      ],
      opts.signal,
    );

    const cleaned = extractJsonText(rawOutput);
    const first = tryParseExtraction(cleaned);
    if (first) return first;

    // One repair round-trip for malformed or schema-invalid output.
    const repairedRaw = await this.complete(
      [
        {
          role: "system",
          content: `${EXTRACTION_PROMPT_V1}\nFix the following invalid JSON so it conforms strictly to the schema. Return JSON only without fences.`,
        },
        { role: "user", content: cleaned.slice(0, 4000) },
      ],
      opts.signal,
    );
    const repaired = tryParseExtraction(extractJsonText(repairedRaw));
    if (repaired) return repaired;

    throw new AppError("AI_OUTPUT_INVALID", {
      message: "Nemotron vision OCR failed to return valid schema output after repair",
    });
  }

  private async complete(messages: unknown[], signal: AbortSignal): Promise<string> {
    const url = `${this.baseUrl.replace(/\/+$/, "")}/chat/completions`;
    const body = JSON.stringify({
      model: this.model,
      temperature: 0,
      max_tokens: this.maxTokens,
      messages,
    });

    for (let attempt = 0; ; attempt++) {
      if (signal.aborted) {
        throw new AppError("AI_TIMEOUT", { message: "AI request was aborted or timed out" });
      }

      try {
        const response = await fetch(url, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${this.apiKey}`,
          },
          body,
          signal,
        });

        if (response.status === 429 || response.status >= 500) {
          await response.body?.cancel();
          if (attempt < MAX_RETRIES) {
            const waitMs =
              response.status === 429
                ? (retryAfterMs(response.headers.get("retry-after")) ?? backoffMs(attempt))
                : backoffMs(attempt + 1);
            await sleepWithSignal(waitMs, signal);
            continue;
          }
          throw new AppError("AI_PROVIDER_UNAVAILABLE", {
            message:
              response.status === 429
                ? "Nemotron provider rate limit exceeded"
                : `Nemotron server error: ${response.status}`,
            details: { status: response.status },
          });
        }

        if (!response.ok) {
          const errorText = await response.text();
          if (response.status === 400 && errorText.includes("safety")) {
            throw new AppError("AI_CONTENT_BLOCKED", {
              message: "Nemotron safety filter triggered",
            });
          }
          throw new AppError("AI_PROVIDER_UNAVAILABLE", {
            message: `Nemotron API failed with status ${response.status}`,
            details: { status: response.status },
          });
        }

        const data: any = await response.json();
        return data?.choices?.[0]?.message?.content || "";
      } catch (err: any) {
        if (err instanceof AppError) throw err;
        if (err?.name === "AbortError" || signal.aborted) {
          throw new AppError("AI_TIMEOUT", { message: "Nemotron request timed out" });
        }
        if (attempt < MAX_RETRIES) {
          await sleepWithSignal(backoffMs(attempt + 1), signal).catch(() => {
            throw new AppError("AI_TIMEOUT", { message: "Nemotron request timed out" });
          });
          continue;
        }
        throw new AppError("AI_PROVIDER_UNAVAILABLE", {
          message: `Nemotron network error: ${err?.message}`,
        });
      }
    }
  }
}

function tryParseExtraction(json: string): ExtractionOutput | null {
  try {
    const parsed: unknown = JSON.parse(json);
    return Value.Check(ExtractionSchema, parsed) ? parsed : null;
  } catch {
    return null;
  }
}

/** Parses a Retry-After header (delta-seconds or HTTP date); null when absent or unparseable. */
function retryAfterMs(header: string | null): number | null {
  if (!header) return null;
  const seconds = Number(header);
  if (Number.isFinite(seconds)) return Math.max(0, seconds * 1000);
  const date = Date.parse(header);
  return Number.isNaN(date) ? null : Math.max(0, date - Date.now());
}
