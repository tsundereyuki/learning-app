import { GoogleGenAI } from "@google/genai";
import { Value } from "@sinclair/typebox/value";
import { env } from "../../config/env.ts";
import { AppError } from "../../lib/errors.ts";
import { backoffMs, extractJsonText, schemaErrors, sleepWithSignal } from "./shared.ts";
import type { GenerationProvider, GenerationRequest, GenerationResult } from "./types.ts";

const MAX_RETRIES = 2;

export class GeminiGenerationProvider implements GenerationProvider {
  private apiKey: string;
  private model: string;
  private client: GoogleGenAI | null = null;

  constructor(options?: { apiKey?: string; model?: string }) {
    this.apiKey = options?.apiKey || env.GEMINI_API_KEY || "";
    this.model = options?.model || env.GEMINI_MODEL || "";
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

    this.client ??= new GoogleGenAI({ apiKey: this.apiKey });

    for (let attempt = 0; ; attempt++) {
      if (opts.signal.aborted) {
        throw new AppError("AI_TIMEOUT", { message: "Gemini request timed out" });
      }
      // Each attempt gets its own deadline on top of the caller's signal.
      const signal = AbortSignal.any([opts.signal, AbortSignal.timeout(env.GEMINI_TIMEOUT_MS)]);

      try {
        const response = await this.client.models.generateContent({
          model: this.model,
          contents: [{ role: "user", parts: [{ text: req.user }] }],
          config: {
            abortSignal: signal,
            systemInstruction: req.system,
            temperature: req.temperature ?? 0.3,
            maxOutputTokens: req.maxOutputTokens ?? 8192,
            responseMimeType: "application/json",
          },
        });

        const rawText = response.text || "";
        let parsed: unknown;
        try {
          parsed = JSON.parse(extractJsonText(rawText));
        } catch (jsonErr: any) {
          throw new AppError("AI_OUTPUT_INVALID", {
            message: `Failed to parse Gemini output as JSON: ${jsonErr.message}`,
          });
        }

        if (!Value.Check(req.schema, parsed)) {
          const errors = schemaErrors(req.schema, parsed);
          throw new AppError("AI_OUTPUT_INVALID", {
            message: `Gemini JSON output did not match schema: ${errors.join(", ")}`,
            details: { errors },
          });
        }

        return {
          data: parsed as T,
          raw: rawText,
          usage: response.usageMetadata as Record<string, any> | undefined,
          generation: { provider: "gemini", model: this.model },
        };
      } catch (err: any) {
        if (err instanceof AppError) throw err;

        if (err?.name === "AbortError" || err?.name === "TimeoutError" || signal.aborted) {
          throw new AppError("AI_TIMEOUT", { message: "Gemini request timed out" });
        }

        const msg = String(err?.message || "").toLowerCase();
        if (msg.includes("safety") || msg.includes("blocked")) {
          throw new AppError("AI_CONTENT_BLOCKED", {
            message: "Gemini content safety blocked response",
          });
        }

        const rateLimited =
          msg.includes("quota") || msg.includes("rate limit") || msg.includes("429");
        const transient =
          msg.includes("500") ||
          msg.includes("503") ||
          msg.includes("network") ||
          msg.includes("fetch");

        if ((rateLimited || transient) && attempt < MAX_RETRIES) {
          try {
            await sleepWithSignal(backoffMs(attempt + 1), opts.signal);
          } catch {
            throw new AppError("AI_TIMEOUT", { message: "Gemini request timed out" });
          }
          continue;
        }

        throw new AppError("AI_PROVIDER_UNAVAILABLE", {
          message: rateLimited
            ? "Gemini quota or rate limit exceeded"
            : transient
              ? `Gemini provider unavailable: ${err?.message}`
              : `Gemini request failed: ${err?.message}`,
        });
      }
    }
  }
}
