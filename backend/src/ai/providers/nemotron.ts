import { env } from "../../config/env.ts";
import { AppError } from "../../lib/errors.ts";
import { EXTRACTION_PROMPT_V1, buildExtractionUserPrompt } from "../prompts/extraction.v1.ts";
import { type ExtractionOutput, ExtractionSchema } from "../schemas/extraction.ts";
import { buildRepairPrompt, firstChoice, postJson, validateModelJson } from "./shared.ts";
import type { ExtractionInput, ExtractionProvider } from "./types.ts";

const LABEL = "Nemotron vision";

/** Vision-LLM page transcription through an OpenAI-compatible chat completions endpoint. */
export class NemotronExtractionProvider implements ExtractionProvider {
  private baseUrl: string;
  private apiKey: string;
  private model: string;
  private maxTokens: number;
  private timeoutMs: number;

  constructor(options?: {
    baseUrl?: string;
    apiKey?: string;
    model?: string;
    maxTokens?: number;
    timeoutMs?: number;
  }) {
    this.baseUrl = options?.baseUrl || env.NEMOTRON_BASE_URL || "";
    this.apiKey = options?.apiKey || env.NEMOTRON_API_KEY || "";
    this.model = options?.model || env.NEMOTRON_MODEL;
    this.maxTokens = options?.maxTokens || env.NEMOTRON_MAX_OUTPUT_TOKENS;
    this.timeoutMs = options?.timeoutMs ?? env.NEMOTRON_TIMEOUT_MS;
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
    const pageRequest = [
      { role: "system", content: EXTRACTION_PROMPT_V1 },
      {
        role: "user",
        content: [
          { type: "text", text: buildExtractionUserPrompt(input.pageHint, input.languageHint) },
          { type: "image_url", image_url: { url: dataUri } },
        ],
      },
    ];

    const first = await this.complete(pageRequest, opts.signal);
    const firstCheck = validateModelJson<ExtractionOutput>(ExtractionSchema, first);
    if (firstCheck.ok) return firstCheck.data;

    // One more round-trip. Malformed JSON is repaired as text; an empty or non-JSON reply has
    // nothing to repair, so the page itself is sent again.
    const looksLikeJson = first.includes("{");
    const retryMessages = looksLikeJson
      ? [
          { role: "system", content: EXTRACTION_PROMPT_V1 },
          { role: "user", content: buildRepairPrompt(firstCheck.errors, first) },
        ]
      : pageRequest;
    const second = await this.complete(retryMessages, opts.signal);
    const secondCheck = validateModelJson<ExtractionOutput>(ExtractionSchema, second);
    if (secondCheck.ok) return secondCheck.data;

    throw new AppError("AI_OUTPUT_INVALID", {
      message: `${LABEL} OCR failed to return valid schema output after repair`,
      details: { errors: secondCheck.errors.slice(0, 10) },
    });
  }

  private async complete(messages: unknown[], signal: AbortSignal): Promise<string> {
    const body = await postJson({
      url: `${this.baseUrl.replace(/\/+$/, "")}/chat/completions`,
      apiKey: this.apiKey,
      signal,
      timeoutMs: this.timeoutMs,
      label: LABEL,
      body: { model: this.model, temperature: 0, max_tokens: this.maxTokens, messages },
    });
    const { content, finishReason } = firstChoice(body);
    if (finishReason === "content_filter") {
      throw new AppError("AI_CONTENT_BLOCKED", { message: `${LABEL} content filter triggered` });
    }
    return content;
  }
}
