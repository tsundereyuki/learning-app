import { env } from "../../config/env.ts";
import { AppError } from "../../lib/errors.ts";
import { detectLanguage } from "../../processing/language.ts";
import type { ExtractionOutput } from "../schemas/extraction.ts";
import { postJson } from "./shared.ts";
import type { ExtractionInput, ExtractionProvider } from "./types.ts";

const LABEL = "NeMo Retriever OCR";

/**
 * Dedicated OCR endpoint (text detections, no LLM). The NEMOTRON_* settings are retained for
 * compatibility with existing deployments.
 */
export class NemoRetrieverOcrProvider implements ExtractionProvider {
  constructor(private options: { baseUrl?: string; apiKey?: string; timeoutMs?: number } = {}) {}

  async extractPage(
    input: ExtractionInput,
    opts: { signal: AbortSignal },
  ): Promise<ExtractionOutput> {
    const url = this.options.baseUrl ?? env.NEMOTRON_BASE_URL;
    const apiKey = this.options.apiKey ?? env.NEMOTRON_API_KEY;
    if (!url || !apiKey) {
      throw new AppError("AI_NOT_CONFIGURED", {
        message: `${LABEL} endpoint and API key are required`,
      });
    }

    const data = await postJson({
      url,
      apiKey,
      signal: opts.signal,
      timeoutMs: this.options.timeoutMs ?? env.NEMOTRON_TIMEOUT_MS,
      label: LABEL,
      body: {
        input: [
          {
            type: "image_url",
            url: `data:${input.mime};base64,${Buffer.from(input.image).toString("base64")}`,
          },
        ],
        merge_levels: ["paragraph"],
      },
    });
    return parseOcrResponse(data);
  }
}

export function parseOcrResponse(value: unknown): ExtractionOutput {
  const data = value as {
    data?: { text_detections?: { text_prediction?: { text?: unknown; confidence?: unknown } }[] }[];
  };
  const detections = data?.data?.[0]?.text_detections;
  if (
    !Array.isArray(detections) ||
    detections.some((item) => typeof item?.text_prediction?.text !== "string")
  ) {
    throw new AppError("AI_OUTPUT_INVALID", {
      message: "NeMo Retriever OCR returned an invalid text-detection response",
    });
  }
  const predictions = detections.map((item) => item.text_prediction!);
  const blocks: ExtractionOutput["blocks"] = predictions
    .filter((item) => (item.text as string).trim())
    .map((item) => ({ type: "paragraph", text: (item.text as string).trim() }));
  const scores = predictions
    .map((item) => item.confidence)
    .filter(
      (score): score is number =>
        typeof score === "number" && Number.isFinite(score) && score >= 0 && score <= 1,
    );
  const mean = scores.length ? scores.reduce((sum, score) => sum + score, 0) / scores.length : null;
  const legibility = !blocks.length
    ? "unreadable"
    : mean === null
      ? "fair"
      : mean >= 0.9
        ? "good"
        : mean >= 0.7
          ? "fair"
          : "poor";
  return {
    language: detectLanguage(blocks.map((block) => block.text).join("\n\n")),
    legibility,
    blocks,
    warnings: legibility === "poor" ? ["OCR_LOW_CONFIDENCE"] : [],
  };
}
