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
  postprocess: (data: any, chunksMap: Map<string, ChunkItem>) => MaterialContent;
}

function buildTaskSpec(
  type: MaterialType,
  options: GenerateMaterialOptions["options"],
  language: string,
  level: string,
): TaskSpec {
  switch (type) {
    case "summary":
      return {
        taskPrompt: buildSummaryTaskPrompt({
          language,
          level,
          length: options.length || "medium",
        }),
        schema: SummaryContentSchema,
        schemaName: "SummaryContent",
        postprocess: postprocessSummary,
      };
    case "flashcards": {
      const count = options.count || 15;
      return {
        taskPrompt: buildFlashcardsTaskPrompt({ count, language, level }),
        schema: FlashcardsContentSchema,
        schemaName: "FlashcardsContent",
        postprocess: (data, chunksMap) => postprocessFlashcards(data, chunksMap, count),
      };
    }
    case "quiz": {
      const count = options.count || 10;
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
        postprocess: (data, chunksMap) => postprocessQuiz(data, chunksMap, count),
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

  const sourceDelimited = [
    `<<<SOURCE title="${sourceTitle.replace(/"/g, "'")}" language="${sourceLanguage}">>>`,
    ...selectedChunks.map((c) => `[${c.id} p${c.page ?? 1}] ${c.text}`),
    "<<<END SOURCE>>>",
  ].join("\n\n");

  const task = buildTaskSpec(type, options, language, level);
  const res = await provider.generateJson(
    {
      system: `${SYSTEM_PROMPT_V1}\n\n${task.taskPrompt}`,
      user: sourceDelimited,
      schema: task.schema,
      schemaName: task.schemaName,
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
    title: buildDefaultMaterialTitle(type, sourceTitle),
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
