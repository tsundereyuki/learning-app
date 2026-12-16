import { describe, expect, it } from "bun:test";
import {
  and,
  asc,
  between,
  desc,
  eq,
  gte,
  ilike,
  inArray,
  isNull,
  lt,
  lte,
  ne,
  notIlike,
  notInArray,
  or,
  sql,
} from "drizzle-orm";
import {
  compileCondition,
  escapeLike,
  likeToRegExp,
  matches,
  ordering,
} from "../../src/db/json/conditions.ts";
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

describe("JSON store condition extensions", () => {
  const job = { status: "running", progress: 40, stage: null, payload: { sourceId: "s1" } };

  it("supports in / not in lists and empty lists", () => {
    expect(matches(schema.jobs, job, inArray(schema.jobs.status, ["queued", "running"]))).toBe(
      true,
    );
    expect(matches(schema.jobs, job, notInArray(schema.jobs.status, ["running"]))).toBe(false);
    expect(matches(schema.jobs, job, inArray(schema.jobs.status, []))).toBe(false);
    // NULL never matches a list, negated or not.
    expect(matches(schema.jobs, job, inArray(schema.jobs.stage, ["x"]))).toBe(false);
    expect(matches(schema.jobs, job, notInArray(schema.jobs.stage, ["x"]))).toBe(false);
  });

  it("supports between, not ilike and boolean literals", () => {
    expect(matches(schema.jobs, job, between(schema.jobs.progress, 10, 40))).toBe(true);
    expect(matches(schema.jobs, job, between(schema.jobs.progress, 41, 90))).toBe(false);
    expect(matches(schema.jobs, job, notIlike(schema.jobs.status, "RUN%"))).toBe(false);
    expect(matches(schema.jobs, job, and(sql`true`, eq(schema.jobs.status, "running")))).toBe(true);
    expect(matches(schema.jobs, job, sql`false`)).toBe(false);
  });

  it("treats escaped LIKE wildcards literally", () => {
    const source = { title: "100% sure_notes" };
    const pattern = `%${escapeLike("0% s")}%`;
    expect(matches(schema.sources, source, ilike(schema.sources.title, pattern))).toBe(true);
    expect(
      matches(schema.sources, { title: "100 x sure" }, ilike(schema.sources.title, pattern)),
    ).toBe(false);
    expect(likeToRegExp(escapeLike("a_b"), false).test("axb")).toBe(false);
    expect(likeToRegExp(escapeLike("a_b"), false).test("a_b")).toBe(true);
  });

  it("compiles a condition once for many rows", () => {
    const test = compileCondition(schema.jobs, eq(schema.jobs.status, "queued"));
    expect([{ status: "queued" }, { status: "running" }].map(test)).toEqual([true, false]);
  });
});
