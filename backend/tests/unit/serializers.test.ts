import { describe, expect, it } from "bun:test";
import {
  containsPattern,
  pageLimit,
  parseDateCursor,
  requireTitle,
  toMaterialSummary,
  truncateText,
} from "../../src/services/serializers.ts";

describe("service serializers and helpers", () => {
  it("clamps page limits", () => {
    expect(pageLimit(undefined)).toBe(20);
    expect(pageLimit(0)).toBe(20);
    expect(pageLimit(-5)).toBe(1);
    expect(pageLimit(500)).toBe(50);
  });

  it("rejects invalid date cursors", () => {
    expect(parseDateCursor("2026-01-01T00:00:00.000Z").toISOString()).toBe(
      "2026-01-01T00:00:00.000Z",
    );
    expect(() => parseDateCursor("not-a-date")).toThrow();
  });

  it("escapes LIKE wildcards in search terms", () => {
    expect(containsPattern("  50%_off ")).toBe("%50\\%\\_off%");
  });

  it("requires non-blank titles", () => {
    expect(requireTitle("  Notes ")).toBe("Notes");
    expect(() => requireTitle("   ")).toThrow();
  });

  it("truncates without splitting characters", () => {
    expect(truncateText("abc", 5)).toBe("abc");
    expect(truncateText("a\u{1D400}b", 2)).toBe("a\u{1D400}");
  });

  it("summarises materials without their content", () => {
    const now = new Date();
    const summary = toMaterialSummary({
      id: "m1",
      userId: "u1",
      sourceId: null,
      type: "flashcards",
      title: "Deck",
      content: { cards: [{}, {}] },
      options: {},
      isSaved: false,
      generatedBy: {},
      createdAt: now,
      updatedAt: now,
    });
    expect(summary.itemCount).toBe(2);
    expect("content" in summary).toBe(false);
  });
});
