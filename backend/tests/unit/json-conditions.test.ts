import { describe, expect, it } from "bun:test";
import { and, asc, desc, eq, gte, ilike, isNull, lt, lte, ne, or, sql } from "drizzle-orm";
import { matches, ordering } from "../../src/db/json/conditions.ts";
import * as schema from "../../src/db/schema.ts";

describe("JSON store condition evaluation", () => {
  const job = {
    userId: "u1",
    status: "running",
    payload: { sourceId: "s1" },
    runAfter: new Date("2026-01-01T00:00:00Z"),
  };

  it("respects and/or precedence inside parentheses", () => {
    const activeForUser = (userId: string) =>
      and(
        eq(schema.jobs.userId, userId),
        or(eq(schema.jobs.status, "queued"), eq(schema.jobs.status, "running")),
      );
    expect(matches(schema.jobs, job, activeForUser("u1"))).toBe(true);
    // Another user's running job must not leak through the `or`.
    expect(matches(schema.jobs, job, activeForUser("u2"))).toBe(false);
  });

  it("compares timestamp columns against date parameters", () => {
    const before = new Date("2026-06-01T00:00:00Z");
    expect(matches(schema.jobs, job, lte(schema.jobs.runAfter, before))).toBe(true);
    expect(matches(schema.jobs, job, lt(schema.jobs.runAfter, before))).toBe(true);
    expect(matches(schema.jobs, job, gte(schema.jobs.runAfter, before))).toBe(false);
  });

  it("supports JSON text lookups, null checks, ne and ilike", () => {
    expect(matches(schema.jobs, job, sql`${schema.jobs.payload}->>'sourceId' = ${"s1"}`)).toBe(
      true,
    );
    expect(matches(schema.jobs, job, sql`${schema.jobs.payload}->>'sourceId' = ${"s2"}`)).toBe(
      false,
    );
    expect(matches(schema.jobs, job, isNull(schema.jobs.stage))).toBe(true);
    expect(matches(schema.jobs, job, ne(schema.jobs.status, "running"))).toBe(false);
    const source = { title: "Biology_Notes 100%" };
    expect(matches(schema.sources, source, ilike(schema.sources.title, "%biology%"))).toBe(true);
    expect(matches(schema.sources, source, ilike(schema.sources.title, "%chem%"))).toBe(false);
  });

  it("resolves bare columns and directions for ordering", () => {
    expect(ordering(schema.sourceChunks, schema.sourceChunks.idx)).toEqual({
      key: "idx",
      descending: false,
    });
    expect(ordering(schema.sourceChunks, asc(schema.sourceChunks.idx)).descending).toBe(false);
    expect(ordering(schema.jobs, desc(schema.jobs.createdAt))).toEqual({
      key: "createdAt",
      descending: true,
    });
  });
});
