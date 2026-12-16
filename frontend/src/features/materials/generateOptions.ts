import type { CreateMaterialParams } from "@/api/endpoints/materials";
import type {
  ContentLanguage,
  Difficulty,
  Level,
  MaterialType,
  QuestionType,
  User,
} from "@/api/types";

export type SummaryLength = "short" | "medium" | "detailed";
export type GenerateLevel = Level | "auto";
type MaterialOptions = NonNullable<CreateMaterialParams["options"]>;

export const MATERIAL_TYPES: MaterialType[] = ["summary", "flashcards", "quiz"];
export const LANGUAGES: ContentLanguage[] = ["auto", "th", "en"];
export const LEVELS: GenerateLevel[] = [
  "auto",
  "primary",
  "lower_secondary",
  "upper_secondary",
  "university",
  "general",
];
export const SUMMARY_LENGTHS: SummaryLength[] = ["short", "medium", "detailed"];
export const DIFFICULTIES: Difficulty[] = ["easy", "medium", "hard", "mixed"];
export const QUESTION_TYPES: QuestionType[] = ["multiple_choice", "true_false", "short_answer"];

/** Count limits per type; the backend accepts 1..50. */
export const COUNT_LIMITS = {
  flashcards: { min: 5, max: 50, step: 5 },
  quiz: { min: 3, max: 30, step: 1 },
} as const;

export interface GenerateOptions {
  language: ContentLanguage;
  level: GenerateLevel;
  pageRange: { from: string; to: string };
  length: SummaryLength;
  flashcardCount: number;
  quizCount: number;
  difficulty: Difficulty;
  questionTypes: QuestionType[];
}

export function isMaterialType(value: unknown): value is MaterialType {
  return value === "summary" || value === "flashcards" || value === "quiz";
}

export function defaultGenerateOptions(
  preferences?: Partial<User["preferences"]> | null,
): GenerateOptions {
  return {
    language: preferences?.contentLanguage ?? "auto",
    level: preferences?.level ?? "general",
    pageRange: { from: "", to: "" },
    length: "medium",
    flashcardCount: 15,
    quizCount: 10,
    difficulty: "mixed",
    questionTypes: [...QUESTION_TYPES],
  };
}

export type PageRangeResult =
  | { kind: "empty" }
  | { kind: "valid"; from: number; to: number }
  | { kind: "invalid" };

/**
 * Validates the optional page range. Both fields empty means "all pages";
 * otherwise both ends must be whole page numbers in order and within the
 * source (when its page count is known).
 */
export function validatePageRange(
  range: GenerateOptions["pageRange"],
  pageCount?: number | null,
): PageRangeResult {
  const fromText = range.from.trim();
  const toText = range.to.trim();
  if (!fromText && !toText) return { kind: "empty" };
  if (!/^\d+$/.test(fromText) || !/^\d+$/.test(toText)) return { kind: "invalid" };
  const from = Number.parseInt(fromText, 10);
  const to = Number.parseInt(toText, 10);
  if (from < 1 || to < from) return { kind: "invalid" };
  if (pageCount && to > pageCount) return { kind: "invalid" };
  return { kind: "valid", from, to };
}

export function buildMaterialOptions(
  type: MaterialType,
  options: GenerateOptions,
  pageCount?: number | null,
): MaterialOptions {
  const range = validatePageRange(options.pageRange, pageCount);
  const common: MaterialOptions = {
    language: options.language,
    level: options.level,
    pageRange: range.kind === "valid" ? { from: range.from, to: range.to } : null,
  };
  switch (type) {
    case "summary":
      return { ...common, length: options.length };
    case "flashcards":
      return { ...common, count: options.flashcardCount };
    case "quiz":
      return {
        ...common,
        count: options.quizCount,
        difficulty: options.difficulty,
        questionTypes: options.questionTypes,
      };
  }
}

export function clampCount(type: "flashcards" | "quiz", value: number): number {
  const { min, max } = COUNT_LIMITS[type];
  return Math.min(max, Math.max(min, value));
}
