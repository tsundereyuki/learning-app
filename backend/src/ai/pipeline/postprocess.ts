import { AppError } from "../../lib/errors.ts";
import type { ChunkItem } from "../../processing/retrieval.ts";
import type { Flashcard, FlashcardsContent } from "../schemas/flashcards.ts";
import type { QuizContent, QuizQuestion } from "../schemas/quiz.ts";
import type { SourceRef, SummaryContent } from "../schemas/summary.ts";

const MAX_QUOTE_CHARS = 200;
const MAX_FRONT_CHARS = 400;
const MAX_BACK_CHARS = 800;
const MIN_QUIZ_RATIO = 0.6;

const EMOJI_PATTERN =
  /\p{Emoji_Presentation}|\p{Extended_Pictographic}\uFE0F|\uFE0F|\u200D|\u20E3/gu;

/** Removes emoji (the app shows none) and collapses the whitespace left behind. */
export function stripEmoji(text: string): string {
  return text
    .replace(EMOJI_PATTERN, "")
    .replace(/[ \t]{2,}/g, " ")
    .replace(/ +\n/g, "\n");
}

/** Trims and strips emoji from model text; non-strings become "". */
function clean(value: unknown): string {
  return typeof value === "string" ? stripEmoji(value).trim() : "";
}

function cleanList(values: unknown): string[] {
  return Array.isArray(values) ? values.map(clean).filter((v) => v.length > 0) : [];
}

export function resolveSourceRefs(
  refs: SourceRef[] | undefined,
  chunksMap: Map<string, ChunkItem>,
): SourceRef[] {
  if (!refs || !Array.isArray(refs)) return [];

  const resolved: SourceRef[] = [];
  const seen = new Set<string>();
  for (const ref of refs) {
    const chunkId = typeof ref?.chunkId === "string" ? ref.chunkId.trim() : "";
    const chunk = chunkId ? chunksMap.get(chunkId) : undefined;
    if (!chunk) continue;

    let validQuote: string | null = null;
    if (typeof ref.quote === "string") {
      const normalizedQuote = ref.quote.replace(/\s+/g, " ").trim();
      const normalizedChunk = chunk.text.replace(/\s+/g, " ");
      if (
        normalizedQuote.length > 0 &&
        normalizedQuote.length <= MAX_QUOTE_CHARS &&
        normalizedChunk.includes(normalizedQuote)
      ) {
        validQuote = normalizedQuote;
      }
    }

    // One reference per chunk and quote is enough.
    const key = `${chunkId}\u0000${validQuote ?? ""}`;
    if (seen.has(key)) continue;
    seen.add(key);

    resolved.push({ chunkId, page: chunk.page, quote: validQuote });
  }

  return resolved;
}

export function postprocessSummary(
  summary: SummaryContent,
  chunksMap: Map<string, ChunkItem>,
): SummaryContent {
  const overview = clean(summary.overview);
  if (!overview) {
    throw new AppError("AI_OUTPUT_INVALID", { message: "Summary overview cannot be empty" });
  }

  const keyPoints = (summary.keyPoints || [])
    .map((kp) => ({
      text: clean(kp.text),
      sourceRefs: resolveSourceRefs(kp.sourceRefs, chunksMap),
    }))
    .filter((kp) => kp.text.length > 0);

  const sections = (summary.sections || [])
    .map((sec) => ({
      heading: clean(sec.heading),
      body: clean(sec.body),
      sourceRefs: resolveSourceRefs(sec.sourceRefs, chunksMap),
    }))
    .filter((sec) => sec.heading.length > 0 && sec.body.length > 0);

  const seenTerms = new Set<string>();
  const glossary = (summary.glossary || [])
    .map((g) => ({ term: clean(g.term), definition: clean(g.definition) }))
    .filter((g) => {
      const key = g.term.toLowerCase();
      if (!g.term || !g.definition || seenTerms.has(key)) return false;
      seenTerms.add(key);
      return true;
    });

  return {
    overview,
    keyPoints,
    sections,
    glossary,
    limitations: cleanList(summary.limitations),
  };
}

export function postprocessFlashcards(
  content: FlashcardsContent,
  chunksMap: Map<string, ChunkItem>,
  targetCount: number,
): FlashcardsContent {
  const processedCards: Flashcard[] = [];
  const seenFronts = new Set<string>();

  for (const card of content.cards || []) {
    const front = clean(card.front);
    const back = clean(card.back);

    if (!front || !back) continue;
    if (front.length > MAX_FRONT_CHARS || back.length > MAX_BACK_CHARS) continue;

    const normalizedFront = front.toLowerCase().replace(/[\s?？.!]+/g, "");
    if (seenFronts.has(normalizedFront)) continue;
    seenFronts.add(normalizedFront);

    processedCards.push({
      id: `card-${processedCards.length + 1}`,
      front,
      back,
      hint: clean(card.hint) || null,
      tags: [...new Set(cleanList(card.tags))].slice(0, 5),
      sourceRefs: resolveSourceRefs(card.sourceRefs, chunksMap),
    });

    if (processedCards.length >= targetCount) break;
  }

  if (processedCards.length === 0) {
    throw new AppError("AI_OUTPUT_INVALID", { message: "No valid flashcards generated" });
  }

  return { cards: processedCards };
}

const TRUE_FALSE_LABELS = {
  th: { true: "จริง", false: "เท็จ" },
  en: { true: "True", false: "False" },
} as const;

const CHOICE_IDS = ["a", "b", "c", "d", "e"];

/**
 * Validates and normalizes quiz questions. Multiple-choice options are shuffled and then
 * relabelled a, b, c, ... in display order, with the answer key remapped to match.
 * `language` selects the true/false labels (Thai unless "en").
 */
export function postprocessQuiz(
  content: QuizContent,
  chunksMap: Map<string, ChunkItem>,
  targetCount: number,
  language = "th",
): QuizContent {
  const validQuestions: QuizQuestion[] = [];
  const seenPrompts = new Set<string>();
  const tfLabels = language === "en" ? TRUE_FALSE_LABELS.en : TRUE_FALSE_LABELS.th;

  for (const q of content.questions || []) {
    const prompt = clean(q.prompt);
    if (!prompt) continue;

    const promptKey = prompt.toLowerCase().replace(/\s+/g, "");
    if (seenPrompts.has(promptKey)) continue;

    const explanation = clean(q.explanation);
    const sourceRefs = resolveSourceRefs(q.sourceRefs, chunksMap);
    const id = `q-${validQuestions.length + 1}`;

    if (q.type === "multiple_choice") {
      const choices = (q.choices || [])
        .map((c) => ({ id: typeof c?.id === "string" ? c.id.trim() : "", text: clean(c?.text) }))
        .filter((c) => c.id && c.text);
      if (choices.length < 3 || choices.length > CHOICE_IDS.length) continue;

      // Duplicate ids or texts make the answer key ambiguous.
      if (new Set(choices.map((c) => c.id)).size !== choices.length) continue;
      if (new Set(choices.map((c) => c.text.toLowerCase())).size !== choices.length) continue;

      const correct = choices.find((c) => c.id === q.correctChoiceId?.trim());
      if (!correct) continue;

      // Shuffle so the correct answer's position is not always the model's favourite slot.
      const shuffled = shuffle(choices);
      const relabelled = shuffled.map((c, i) => ({ id: CHOICE_IDS[i], text: c.text }));

      validQuestions.push({
        id,
        type: "multiple_choice",
        prompt,
        choices: relabelled,
        correctChoiceId: CHOICE_IDS[shuffled.indexOf(correct)],
        acceptedAnswers: null,
        modelAnswer: null,
        explanation,
        difficulty: q.difficulty || "medium",
        sourceRefs,
      });
    } else if (q.type === "true_false") {
      // An unknown answer key would silently grade every response against a guess; drop it.
      const key = q.correctChoiceId?.trim().toLowerCase();
      if (key !== "true" && key !== "false") continue;

      validQuestions.push({
        id,
        type: "true_false",
        prompt,
        choices: [
          { id: "true", text: tfLabels.true },
          { id: "false", text: tfLabels.false },
        ],
        correctChoiceId: key,
        acceptedAnswers: null,
        modelAnswer: null,
        explanation,
        difficulty: q.difficulty || "easy",
        sourceRefs,
      });
    } else if (q.type === "short_answer") {
      const accepted = [...new Set(cleanList(q.acceptedAnswers))];
      const modelAnswer = clean(q.modelAnswer) || accepted[0];
      if (!modelAnswer) continue;

      validQuestions.push({
        id,
        type: "short_answer",
        prompt,
        choices: null,
        correctChoiceId: null,
        acceptedAnswers: accepted.length > 0 ? accepted : [modelAnswer],
        modelAnswer,
        explanation,
        difficulty: q.difficulty || "medium",
        sourceRefs,
      });
    } else {
      continue;
    }

    seenPrompts.add(promptKey);
    if (validQuestions.length >= targetCount) break;
  }

  const minRequired = Math.max(1, Math.ceil(targetCount * MIN_QUIZ_RATIO));
  if (validQuestions.length < minRequired) {
    throw new AppError("AI_OUTPUT_INVALID", {
      message: `Only ${validQuestions.length} valid questions generated out of ${targetCount} requested`,
    });
  }

  return { questions: validQuestions };
}

function shuffle<T>(array: T[]): T[] {
  const result = [...array];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

const MATERIAL_TITLE_LABELS = {
  th: { summary: "สรุป", flashcards: "แฟลชการ์ด", quiz: "แบบทดสอบ" },
  en: { summary: "Summary", flashcards: "Flashcards", quiz: "Quiz" },
} as const;

/** Default material title in the material's language (Thai unless "en"). */
export function buildDefaultMaterialTitle(
  type: keyof (typeof MATERIAL_TITLE_LABELS)["th"],
  sourceTitle: string,
  language = "th",
): string {
  const labels = language === "en" ? MATERIAL_TITLE_LABELS.en : MATERIAL_TITLE_LABELS.th;
  return `${labels[type]} - ${sourceTitle}`;
}
