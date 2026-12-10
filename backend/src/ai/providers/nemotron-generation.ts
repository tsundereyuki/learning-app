import { env } from "../../config/env.ts";
import { AppError } from "../../lib/errors.ts";
import { firstChoice, postJson } from "./shared.ts";
import { generateStructured } from "./structured.ts";
import type { GenerationProvider, GenerationRequest, GenerationResult } from "./types.ts";

const LABEL = "Nemotron generation";

/** Text generation through an OpenAI-compatible chat completions endpoint (used as the backup). */
export class NemotronGenerationProvider implements GenerationProvider {
  constructor(
    private options: { baseUrl?: string; apiKey?: string; model?: string; timeoutMs?: number } = {},
  ) {}

  async generateJson<T = unknown>(
    req: GenerationRequest,
    opts: { signal: AbortSignal },
  ): Promise<GenerationResult<T>> {
    const apiKey = this.options.apiKey ?? env.NEMOTRON_GENERATION_API_KEY ?? env.NEMOTRON_API_KEY;
    const model = this.options.model ?? env.NEMOTRON_GENERATION_MODEL;
    const baseUrl = (this.options.baseUrl ?? env.NEMOTRON_GENERATION_BASE_URL).replace(/\/+$/, "");
    if (!apiKey) {
      throw new AppError("AI_NOT_CONFIGURED", { message: `${LABEL} API key is missing` });
    }
    if (opts.signal.aborted) {
      throw new AppError("AI_TIMEOUT", { message: `${LABEL} was canceled` });
    }

    const timeoutMs = this.options.timeoutMs ?? env.NEMOTRON_GENERATION_TIMEOUT_MS;
    const result = await generateStructured<T>(req, opts.signal, LABEL, async (system, turns) => {
      const body = await postJson({
        url: `${baseUrl}/chat/completions`,
        apiKey,
        signal: opts.signal,
        timeoutMs,
        label: LABEL,
        body: {
          model,
          stream: false,
          temperature: req.temperature ?? 0.3,
          max_tokens: req.maxOutputTokens ?? 8192,
          chat_template_kwargs: { enable_thinking: false },
          response_format: { type: "json_object" },
          messages: [{ role: "system", content: system }, ...turns],
        },
      });
      const { content, finishReason } = firstChoice(body);
      if (finishReason === "content_filter") {
        throw new AppError("AI_CONTENT_BLOCKED", { message: `${LABEL} content filter triggered` });
      }
      return {
        text: content,
        truncated: finishReason === "length",
        usage: (body as { usage?: Record<string, any> }).usage,
      };
    });

    return { ...result, generation: { provider: "nemotron", model } };
  }
}
