import {
  ApiError,
  type GenerateContentConfig,
  type GenerateContentResponse,
  GoogleGenAI,
  type ThinkingLevel,
} from "@google/genai";
import { env } from "../../config/env.ts";
import { AppError } from "../../lib/errors.ts";
import { backoffMs, isAbortLike, sleepWithSignal } from "./shared.ts";
import { type ChatTurn, generateStructured } from "./structured.ts";
import type { GenerationProvider, GenerationRequest, GenerationResult } from "./types.ts";

const MAX_RETRIES = 2;
const RETRYABLE_STATUSES = new Set([408, 429, 500, 502, 503, 504]);
const LABEL = "Gemini";

export class GeminiGenerationProvider implements GenerationProvider {
  private apiKey: string;
  private model: string;
  private timeoutMs: number;
  private client: GoogleGenAI | null = null;

  constructor(options?: { apiKey?: string; model?: string; timeoutMs?: number }) {
    this.apiKey = options?.apiKey || env.GEMINI_API_KEY || "";
    this.model = options?.model || env.GEMINI_MODEL || "";
    this.timeoutMs = options?.timeoutMs ?? env.GEMINI_TIMEOUT_MS;
  }

  public async generateJson<T = unknown>(
    req: GenerationRequest,
    opts: { signal: AbortSignal },
  ): Promise<GenerationResult<T>> {
    if (!this.apiKey || !this.model) {
      const missing: string[] = [];
      if (!this.apiKey) missing.push("GEMINI_API_KEY");
      if (!this.model) missing.push("GEMINI_MODEL");
      throw new AppError("AI_NOT_CONFIGURED", {
        message: "Gemini generation credentials are not configured",
        details: { missing },
      });
    }
    if (opts.signal.aborted) {
      throw new AppError("AI_TIMEOUT", { message: "Gemini request was canceled" });
    }

    const result = await generateStructured<T>(req, opts.signal, LABEL, async (system, turns) => {
      const response = await this.callWithRetry(req, system, turns, opts.signal);

      const blockReason = response.promptFeedback?.blockReason;
      const candidate = response.candidates?.[0];
      const finishReason = candidate?.finishReason;
      if (
        blockReason ||
        finishReason === "SAFETY" ||
        finishReason === "PROHIBITED_CONTENT" ||
        finishReason === "BLOCKLIST" ||
        finishReason === "SPII"
      ) {
        throw new AppError("AI_CONTENT_BLOCKED", {
          message: "Gemini content safety blocked the response",
          details: { blockReason: blockReason ?? finishReason ?? null },
        });
      }

      return {
        text: response.text ?? "",
        truncated: finishReason === "MAX_TOKENS",
        usage: response.usageMetadata as Record<string, any> | undefined,
      };
    });

    return { ...result, generation: { provider: "gemini", model: this.model } };
  }

  private async callWithRetry(
    req: GenerationRequest,
    system: string,
    turns: ChatTurn[],
    callerSignal: AbortSignal,
  ): Promise<GenerateContentResponse> {
    this.client ??= new GoogleGenAI({ apiKey: this.apiKey });
    const timeoutError = () =>
      new AppError("AI_TIMEOUT", { message: "Gemini request timed out or was canceled" });

    for (let attempt = 0; ; attempt++) {
      if (callerSignal.aborted) throw timeoutError();
      // Each attempt gets its own deadline on top of the caller's signal.
      const signal = AbortSignal.any([callerSignal, AbortSignal.timeout(this.timeoutMs)]);

      const config: GenerateContentConfig = {
        abortSignal: signal,
        systemInstruction: system,
        temperature: req.temperature ?? 0.3,
        maxOutputTokens: req.maxOutputTokens ?? 8192,
        responseMimeType: "application/json",
      };
      const thinkingLevel = env.GEMINI_THINKING_LEVEL?.trim().toUpperCase();
      if (thinkingLevel) {
        config.thinkingConfig = { thinkingLevel: thinkingLevel as ThinkingLevel };
      }

      try {
        return await this.client.models.generateContent({
          model: this.model,
          contents: turns.map((turn) => ({
            role: turn.role === "assistant" ? "model" : "user",
            parts: [{ text: turn.content }],
          })),
          config,
        });
      } catch (err: unknown) {
        if (err instanceof AppError) throw err;
        if (signal.aborted || isAbortLike(err)) throw timeoutError();

        const status = err instanceof ApiError ? err.status : undefined;
        const message = err instanceof Error ? err.message : String(err);

        if (status === 401 || status === 403) {
          throw new AppError("AI_NOT_CONFIGURED", {
            message: "Gemini rejected the configured API key",
            details: { status },
          });
        }
        if (status === 400 && /safety|blocked/i.test(message)) {
          throw new AppError("AI_CONTENT_BLOCKED", {
            message: "Gemini content safety blocked the request",
          });
        }

        // Without an HTTP status the failure happened before a response (network, DNS, TLS).
        const transient = status === undefined || RETRYABLE_STATUSES.has(status);
        if (transient && attempt < MAX_RETRIES) {
          try {
            await sleepWithSignal(backoffMs(attempt + 1), callerSignal);
          } catch {
            throw timeoutError();
          }
          continue;
        }

        throw new AppError("AI_PROVIDER_UNAVAILABLE", {
          message:
            status === 429
              ? "Gemini quota or rate limit exceeded"
              : `Gemini request failed${status ? ` with status ${status}` : ""}: ${message}`,
          ...(status ? { details: { status } } : {}),
        });
      }
    }
  }
}
