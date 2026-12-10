import { describe, expect, it } from "bun:test";
import {
  postprocessFlashcards,
  postprocessQuiz,
  postprocessSummary,
  resolveSourceRefs,
} from "../../src/ai/pipeline/postprocess.ts";
import type { ChunkItem } from "../../src/processing/retrieval.ts";

describe("Post-Processing & Validation", () => {
  const chunksMap = new Map<string, ChunkItem>([
    [
      "c0",
      {
        id: "c0",
        index: 0,
        page: 1,
        text: "การสังเคราะห์ด้วยแสงเกิดขึ้นในคลอโรพลาสต์ของพืช",
        charCount: 46,
      },
    ],
  ]);

  it("verifies verbatim quote and keeps only exact substrings <= 200 chars", () => {
    const refs = [
      {
        chunkId: "c0",
        page: null,
        quote: "เกิดขึ้นในคลอโรพลาสต์", // exact match
      },
      {
        chunkId: "c0",
        page: null,
        quote: "ข้อความที่ไม่ได้มีอยู่ในเอกสารเลย", // fabricated
      },
      {
        chunkId: "c999", // non-existent chunk
        page: null,
        quote: null,
      },
    ];

    const resolved = resolveSourceRefs(refs, chunksMap);
    expect(resolved.length).toBe(2); // c999 dropped
    expect(resolved[0].page).toBe(1); // page filled from chunk
    expect(resolved[0].quote).toBe("เกิดขึ้นในคลอโรพลาสต์");
    expect(resolved[1].quote).toBeNull(); // fabricated quote set to null
  });

  it("postprocesses summary content correctly", () => {
    const raw = {
      overview: "ภาพรวมของบทเรียน",
      keyPoints: [
        { text: "ประเด็นหลัก 1", sourceRefs: [{ chunkId: "c0", page: null, quote: null }] },
      ],
      sections: [{ heading: "หัวข้อ 1", body: "เนื้อหา 1", sourceRefs: [] }],
      glossary: [{ term: "คลอโรพลาสต์", definition: "ออร์แกเนลล์" }],
      limitations: [],
    };

    const processed = postprocessSummary(raw, chunksMap);
    expect(processed.overview).toBe("ภาพรวมของบทเรียน");
    expect(processed.keyPoints[0].sourceRefs[0].page).toBe(1);
  });

  it("postprocesses and deduplicates flashcards", () => {
    const raw = {
      cards: [
        { id: "x", front: "แสงสำคัญไหม?", back: "สำคัญมาก", hint: null, tags: [], sourceRefs: [] },
        { id: "y", front: "แสงสำคัญไหม?", back: "ซ้ำซ้อน", hint: null, tags: [], sourceRefs: [] },
      ],
    };

    const processed = postprocessFlashcards(raw, chunksMap, 5);
    expect(processed.cards.length).toBe(1);
    expect(processed.cards[0].id).toBe("card-1");
  });

  it("enforces quiz integrity and choice distribution", () => {
    const raw = {
      questions: [
        {
          id: "q1",
          type: "multiple_choice" as const,
          prompt: "ข้อใดถูกต้อง?",
          choices: [
            { id: "a", text: "ตัวเลือก A" },
            { id: "b", text: "ตัวเลือก B" },
            { id: "c", text: "ตัวเลือก C" },
          ],
          correctChoiceId: "a",
          acceptedAnswers: null,
          modelAnswer: null,
          explanation: "เหตุผล",
          difficulty: "easy" as const,
          sourceRefs: [],
        },
      ],
    };

    const processed = postprocessQuiz(raw, chunksMap, 1);
    expect(processed.questions.length).toBe(1);
    expect(processed.questions[0].id).toBe("q-1");
  });

  it("drops quotes that are empty after trimming", () => {
    const [ref] = resolveSourceRefs([{ chunkId: "c0", page: null, quote: "   " }], chunksMap);
    expect(ref.quote).toBeNull();
  });

  it("drops true/false questions without a valid answer key and empty short answers", () => {
    const base = {
      choices: null,
      acceptedAnswers: null,
      modelAnswer: null,
      explanation: "",
      difficulty: "easy" as const,
      sourceRefs: [],
    };
    const raw = {
      questions: [
        { ...base, id: "a", type: "true_false" as const, prompt: "ข้อ 1", correctChoiceId: "yes" },
        { ...base, id: "b", type: "true_false" as const, prompt: "ข้อ 2", correctChoiceId: "false" },
        {
          ...base,
          id: "c",
          type: "short_answer" as const,
          prompt: "ข้อ 3",
          correctChoiceId: null,
          modelAnswer: "  ",
        },
      ],
    };
    const processed = postprocessQuiz(raw, chunksMap, 1);
    expect(processed.questions).toHaveLength(1);
    expect(processed.questions[0].prompt).toBe("ข้อ 2");
    expect(processed.questions[0].correctChoiceId).toBe("false");
  });
});

describe("Quiz normalization", () => {
  const base = {
    acceptedAnswers: null,
    modelAnswer: null,
    explanation: "",
    difficulty: "easy" as const,
    sourceRefs: [],
  };

  it("relabels shuffled choices a-d and keeps the answer key pointing at the right text", () => {
    for (let run = 0; run < 20; run++) {
      const { questions } = postprocessQuiz(
        {
          questions: [
            {
              ...base,
              id: "x",
              type: "multiple_choice",
              prompt: "Which is right?",
              choices: [
                { id: "a", text: "Right" },
                { id: "b", text: "Wrong 1" },
                { id: "c", text: "Wrong 2" },
                { id: "d", text: "Wrong 3" },
              ],
              correctChoiceId: "a",
            },
          ],
        },
        new Map(),
        1,
      );
      const [q] = questions;
      expect(q.choices?.map((c) => c.id)).toEqual(["a", "b", "c", "d"]);
      expect(q.choices?.find((c) => c.id === q.correctChoiceId)?.text).toBe("Right");
    }
  });

  it("uses English true/false labels for English material and strips emoji", () => {
    const { questions } = postprocessQuiz(
      {
        questions: [
          {
            ...base,
            id: "x",
            type: "true_false",
            prompt: "Plants need light ✅",
            choices: null,
            correctChoiceId: "TRUE",
          },
        ],
      },
      new Map(),
      1,
      "en",
    );
    expect(questions[0].prompt).toBe("Plants need light");
    expect(questions[0].choices?.map((c) => c.text)).toEqual(["True", "False"]);
    expect(questions[0].correctChoiceId).toBe("true");
  });
});
