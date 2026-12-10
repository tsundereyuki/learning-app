import { describe, expect, it } from "bun:test";
import { Type } from "@sinclair/typebox";
import { FallbackGenerationProvider } from "../../src/ai/providers/fallback.ts";
import {
  buildJsonSystemPrompt,
  coerceToSchema,
  parseModelJson,
  validateModelJson,
} from "../../src/ai/providers/shared.ts";
import { generateStructured } from "../../src/ai/providers/structured.ts";
import type { GenerationProvider } from "../../src/ai/providers/types.ts";
import { AppError } from "../../src/lib/errors.ts";

const schema = Type.Object({
  answer: Type.String(),
  tags: Type.Array(Type.String(), { default: [] }),
  score: Type.Number(),
});
const request = { system: "Tutor", user: "Q", schema, schemaName: "Answer" };

describe("JSON output repair", () => {
  it("repairs trailing commas, curly quotes and raw newlines", () => {
    expect(parseModelJson('{"a": [1, 2,],}')).toEqual({ a: [1, 2] });
    expect(parseModelJson("{“a”: “b”}")).toEqual({ a: "b" });
    expect(parseModelJson('{"a": "line one\nline two"}')).toEqual({ a: "line one\nline two" });
    expect(() => parseModelJson("no json here")).toThrow();
  });

  it("coerces toward the schema without inventing required content", () => {
    expect(coerceToSchema(schema, { answer: "x", score: "3", extra: true })).toEqual({
      answer: "x",
      tags: [],
      score: 3,
    });
    expect(coerceToSchema(schema, { tags: [] })).toBeNull();
  });

  it("reports parse and schema failures separately", () => {
    expect(validateModelJson(schema, "nope")).toMatchObject({ ok: false, reason: "parse" });
    expect(validateModelJson(schema, '{"answer": 1}')).toMatchObject({
      ok: false,
      reason: "schema",
    });
  });

  it("puts the schema and the no-emoji rule in the system prompt", () => {
    const prompt = buildJsonSystemPrompt(request);
    expect(prompt).toContain('"answer"');
    expect(prompt).toContain("Answer");
    expect(prompt).toContain("Do not use emojis");
  });
});

describe("generateStructured", () => {
  it("asks the model once to repair invalid output", async () => {
    const calls: number[] = [];
    const result = await generateStructured<{ answer: string }>(
      request,
      new AbortController().signal,
      "Test",
      async (_system, turns) => {
        calls.push(turns.length);
        return { text: calls.length === 1 ? "{oops" : '{"answer":"ok","score":1}' };
      },
    );
    expect(result.data.answer).toBe("ok");
    expect(calls).toEqual([1, 3]);
  });

  it("fails with AI_OUTPUT_INVALID after the repair attempt", async () => {
    let calls = 0;
    await expect(
      generateStructured(request, new AbortController().signal, "Test", async () => {
        calls++;
        return { text: "{}" };
      }),
    ).rejects.toMatchObject({ code: "AI_OUTPUT_INVALID" });
    expect(calls).toBe(2);
  });
});

describe("Fallback when the backup is not configured", () => {
  it("reports the primary error instead of AI_NOT_CONFIGURED", async () => {
    const failing = (
      code: "AI_PROVIDER_UNAVAILABLE" | "AI_NOT_CONFIGURED",
    ): GenerationProvider => ({
      generateJson: async () => {
        throw new AppError(code);
      },
    });
    const provider = new FallbackGenerationProvider(
      failing("AI_PROVIDER_UNAVAILABLE"),
      failing("AI_NOT_CONFIGURED"),
      100,
    );
    await expect(
      provider.generateJson(request, { signal: new AbortController().signal }),
    ).rejects.toMatchObject({ code: "AI_PROVIDER_UNAVAILABLE" });
  });
});
