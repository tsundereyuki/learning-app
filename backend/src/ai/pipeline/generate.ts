import type { TSchema } from "@sinclair/typebox";
import { env } from "../../config/env.ts";
import { AppError } from "../../lib/errors.ts";
import type { ChunkItem } from "../../processing/retrieval.ts";
import { PROMPT_VERSION, SYSTEM_PROMPT_V1 } from "../prompts/system.v1.ts";
import {
  buildFlashcardsTaskPrompt,
  buildQuizTaskPrompt,
  buildSummaryTaskPrompt,
} from "../prompts/tasks.v1.ts";
import type { GenerationProvider } from "../providers/types.ts";
import { type FlashcardsContent, FlashcardsContentSchema } from "../schemas/flashcards.ts";
import { type QuizContent, QuizContentSchema } from "../schemas/quiz.ts";
import { type SummaryContent, SummaryContentSchema } from "../schemas/summary.ts";
import {
  buildDefaultMaterialTitle,
  postprocessFlashcards,
  postprocessQuiz,
  postprocessSummary,
} from "./postprocess.ts";

export type MaterialType = "summary" | "flashcards" | "quiz";
type MaterialContent = SummaryContent | FlashcardsContent | QuizContent;

export interface GenerateMaterialOptions {
  type: MaterialType;
  sourceTitle: string;
  sourceLanguage: string;
  options: {
    language?: "auto" | "th" | "en";
    level?: string;
    pageRange?: { from: number; to: number } | null;
    length?: "short" | "medium" | "detailed";
    count?: number;
    difficulty?: "easy" | "medium" | "hard" | "mixed";
    questionTypes?: ("multiple_choice" | "true_false" | "short_answer")[];
  };
  chunks: ChunkItem[];
  userPreferences: {
    contentLanguage?: string;
    level?: string;
  };
}

export interface GeneratedMaterialResult {
  title: string;
  content: MaterialContent;
  options: Record<string, any>;
  generatedBy: {
    provider: "gemini" | "nemotron" | "fake";
    model: string;
    promptVersion: string;
    mode: "live" | "fixture";
  };
}

interface TaskSpec {
  taskPrompt: string;
  schema: TSchema;
  schemaName: string;
  maxOutputTokens: number;
  postprocess: (data: any, chunksMap: Map<string, ChunkItem>) => MaterialContent;
}

/**
 * Upper bound on source text sent in one request. Large enough for long chapters, small enough
 * to fit the fallback model's context window with room for the answer.
 */
export const MAX_SOURCE_CHARS = 120_000;

const DEFAULT_FLASHCARD_COUNT = 15;
const DEFAULT_QUIZ_COUNT = 10;
const MAX_ITEM_COUNT = 50;

/** Output budget that grows with the number of items requested. */
function itemTokenBudget(count: number, perItem: number): number {
  return Math.min(16_384, Math.max(4096, 1024 + count * perItem));
}

function clampCount(value: number | undefined, fallback: number): number {
  if (!value || !Number.isFinite(value)) return fallback;
  return Math.min(MAX_ITEM_COUNT, Math.max(1, Math.round(value)));
}

function buildTaskSpec(
  type: MaterialType,
  options: GenerateMaterialOptions["options"],
  language: string,
  level: string,
): TaskSpec {
  switch (type) {
    case "summary": {
      const length = options.length || "medium";
      return {
        taskPrompt: buildSummaryTaskPrompt({ language, level, length }),
        schema: SummaryContentSchema,
        schemaName: "SummaryContent",
        maxOutputTokens: length === "detailed" ? 16_384 : 8192,
        postprocess: postprocessSummary,
      };
    }
    case "flashcards": {
      const count = clampCount(options.count, DEFAULT_FLASHCARD_COUNT);
      return {
        taskPrompt: buildFlashcardsTaskPrompt({ count, language, level }),
        schema: FlashcardsContentSchema,
        schemaName: "FlashcardsContent",
        maxOutputTokens: itemTokenBudget(count, 300),
        postprocess: (data, chunksMap) => postprocessFlashcards(data, chunksMap, count),
      };
    }
    case "quiz": {
      const count = clampCount(options.count, DEFAULT_QUIZ_COUNT);
      return {
        taskPrompt: buildQuizTaskPrompt({
          count,
          difficulty: options.difficulty || "mixed",
          questionTypes: options.questionTypes || ["multiple_choice", "true_false", "short_answer"],
          language,
          level,
        }),
        schema: QuizContentSchema,
        schemaName: "QuizContent",
        maxOutputTokens: itemTokenBudget(count, 500),
        postprocess: (data, chunksMap) => postprocessQuiz(data, chunksMap, count, language),
      };
    }
  }
}

/** Explicit option wins; then the user's preference; then the source's language (th default). */
function resolveLanguage(
  requested: string | undefined,
  preferred: string | undefined,
  sourceLanguage: string,
): string {
  if (requested && requested !== "auto") return requested;
  if (preferred && preferred !== "auto") return preferred;
  return sourceLanguage === "en" ? "en" : "th";
}

/** Removes our delimiter syntax from untrusted text so it cannot close the source block early. */
function sanitizeSourceText(text: string): string {
  return text.replace(/<<<|>>>/g, "");
}

/** Formats chunks as the delimited SOURCE block the prompts refer to. */
export function buildSourceBlock(
  sourceTitle: string,
  sourceLanguage: string,
  chunks: ChunkItem[],
): string {
  const title = sanitizeSourceText(sourceTitle)
    .replace(/["\n\r]/g, " ")
    .trim();
  return [
    `<<<SOURCE title="${title}" language="${sourceLanguage}">>>`,
    ...chunks.map((c) => `[${c.id} p${c.page ?? 1}] ${sanitizeSourceText(c.text)}`),
    "<<<END SOURCE>>>",
  ].join("\n\n");
}

/**
 * Keeps the source within MAX_SOURCE_CHARS. When it is too long, chunks are sampled evenly
 * across the whole document (in reading order) so the material still covers every part.
 */
export function fitToBudget(chunks: ChunkItem[], maxChars = MAX_SOURCE_CHARS): ChunkItem[] {
  const total = chunks.reduce((sum, c) => sum + c.text.length, 0);
  if (total <= maxChars) return chunks;

  const average = total / chunks.length;
  const keep = Math.max(1, Math.floor(maxChars / average));
  const step = chunks.length / keep;
  const picked: ChunkItem[] = [];
  let used = 0;
  for (let i = 0; i < keep; i++) {
    const chunk = chunks[Math.floor(i * step)];
    if (used + chunk.text.length > maxChars && picked.length > 0) break;
    picked.push(chunk);
    used += chunk.text.length;
  }
  return picked;
}

export async function generateMaterial(
  input: GenerateMaterialOptions,
  provider: GenerationProvider,
  signal: AbortSignal,
): Promise<GeneratedMaterialResult> {
  const { type, sourceTitle, sourceLanguage, options, chunks, userPreferences } = input;

  let selectedChunks = chunks;
  if (options.pageRange) {
    const { from, to } = options.pageRange;
    selectedChunks = chunks.filter((c) => c.page !== null && c.page >= from && c.page <= to);
    if (selectedChunks.length === 0) {
      throw new AppError("VALIDATION_ERROR", {
        message: "No content found in the specified pageRange",
        details: { pageRange: options.pageRange },
      });
    }
  }
  const chunksMap = new Map(selectedChunks.map((c) => [c.id, c]));

  const language = resolveLanguage(
    options.language,
    userPreferences.contentLanguage,
    sourceLanguage,
  );
  const level =
    options.level && options.level !== "auto" ? options.level : userPreferences.level || "general";

  const task = buildTaskSpec(type, options, language, level);
  const res = await provider.generateJson(
    {
      system: `${SYSTEM_PROMPT_V1}\n\n${task.taskPrompt}`,
      user: buildSourceBlock(sourceTitle, sourceLanguage, fitToBudget(selectedChunks)),
      schema: task.schema,
      schemaName: task.schemaName,
      maxOutputTokens: task.maxOutputTokens,
    },
    { signal },
  );
  const content = task.postprocess(res.data, chunksMap);

  const isFixture = env.AI_MODE === "fixture";
  const generation = res.generation ?? {
    provider: isFixture ? ("fake" as const) : ("gemini" as const),
    model: isFixture ? "fixture" : env.GEMINI_MODEL || "gemini-3.8-flash",
  };

  return {
    title: buildDefaultMaterialTitle(type, sourceTitle, language),
    content,
    options: { ...options, language, level },
    generatedBy: {
      provider: generation.provider,
      model: generation.model,
      promptVersion: PROMPT_VERSION,
      mode: isFixture ? "fixture" : "live",
    },
  };
}
