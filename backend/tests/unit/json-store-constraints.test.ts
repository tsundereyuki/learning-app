import { expect, it } from "bun:test";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

// Runs in a child process so the store points at an isolated temporary file.
const scenario = `
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { eq, sql } from "drizzle-orm";
import { getDb, isForeignKeyViolation, isUniqueViolation, schema } from "./src/db/client.ts";

const db = getDb();
const rejects = async (promise, predicate) => {
  try {
    await promise;
  } catch (error) {
    assert.ok(predicate(error), String(error));
    return;
  }
  assert.fail("expected the query to fail");
};

const [user] = await db.insert(schema.users).values({ clerkUserId: "user_a", email: "a@x.io" }).returning();
// Defaults: random id, timestamps, JSON default copies, and null for omitted nullable columns.
assert.match(user.id, /^[0-9a-f-]{36}$/);
assert.ok(user.createdAt instanceof Date);
assert.equal(user.consentVersion, null);
assert.equal(user.isGuest, false);

// Unique columns; NULLs never clash.
await rejects(db.insert(schema.users).values({ clerkUserId: "user_a" }), isUniqueViolation);
await db.insert(schema.users).values({ clerkUserId: "user_b" });
await db.insert(schema.users).values({ clerkUserId: "user_c" });
await rejects(
  db.update(schema.users).set({ email: "a@x.io" }).where(eq(schema.users.clerkUserId, "user_b")),
  isUniqueViolation,
);

// NOT NULL without default is rejected.
await rejects(db.insert(schema.sources).values({ userId: user.id }), (e) => e.code === "23502");

// Foreign keys must reference an existing parent.
await rejects(
  db.insert(schema.conversations).values({ userId: "00000000-0000-4000-8000-000000000000" }),
  isForeignKeyViolation,
);

// jobs.startedAt has no default and must stay null on insert.
const [job] = await db.insert(schema.jobs).values({ userId: user.id, type: "t" }).returning();
assert.equal(job.startedAt, null);
assert.ok(job.runAfter instanceof Date);

// Results are copies: mutating them never changes the store.
const [copy] = await db.select().from(schema.users).where(eq(schema.users.id, user.id));
copy.preferences.injected = true;
const [fresh] = await db.select().from(schema.users).where(eq(schema.users.id, user.id));
assert.equal(fresh.preferences.injected, undefined);

// A failed transaction rolls back every statement it ran.
await rejects(
  db.transaction(async (tx) => {
    await tx.insert(schema.conversations).values({ userId: user.id, title: "rolled back" });
    throw new Error("boom");
  }),
  (e) => e.message === "boom",
);
assert.equal((await db.select().from(schema.conversations)).length, 0);

// A failing statement inside a batch insert leaves no partial rows.
const [conversation] = await db.insert(schema.conversations).values({ userId: user.id }).returning();
const clientMessageId = "11111111-1111-4111-8111-111111111111";
await rejects(
  db.insert(schema.messages).values([
    { conversationId: conversation.id, userId: user.id, role: "user", content: "a", clientMessageId },
    { conversationId: conversation.id, userId: user.id, role: "user", content: "b", clientMessageId },
  ]),
  isUniqueViolation,
);
assert.equal((await db.select().from(schema.messages)).length, 0);

// Concurrent read-modify-write transactions are serialised.
await db.insert(schema.usageCounters).values({ userId: user.id, day: "2026-01-01" });
await Promise.all(
  Array.from({ length: 10 }, () =>
    db.transaction(async (tx) => {
      const [row] = await tx.select().from(schema.usageCounters);
      await Bun.sleep(1);
      await tx.update(schema.usageCounters).set({ generations: row.generations + 1 });
    }),
  ),
);
const [counter] = await db.select().from(schema.usageCounters);
assert.equal(counter.generations, 10);

// Upsert with an SQL increment, and ON CONFLICT DO NOTHING.
await db
  .insert(schema.usageCounters)
  .values({ userId: user.id, day: "2026-01-01", chatMessages: 1 })
  .onConflictDoUpdate({
    target: [schema.usageCounters.userId, schema.usageCounters.day],
    set: { chatMessages: sql\`\${schema.usageCounters.chatMessages} + 1\` },
  });
const skipped = await db
  .insert(schema.usageCounters)
  .values({ userId: user.id, day: "2026-01-01" })
  .onConflictDoNothing()
  .returning();
assert.equal(skipped.length, 0);
const [after] = await db.select().from(schema.usageCounters);
assert.equal(after.chatMessages, 1);
assert.equal(after.generations, 10);

// Everything committed is on disk as plain JSON.
const disk = JSON.parse(readFileSync(process.env.JSON_DB_PATH, "utf8"));
assert.equal(disk.usageCounters[0].generations, 10);
assert.equal(disk.conversations.length, 1);
assert.equal(typeof disk.users[0].createdAt, "string");
`;

it("enforces constraints and makes transactions atomic and serialised", () => {
  const root = mkdtempSync(join(tmpdir(), "study-json-constraints-"));
  try {
    const child = Bun.spawnSync({
      cmd: [Bun.which("bun") ?? "bun", "-e", scenario],
      cwd: resolve(import.meta.dir, "../.."),
      stdout: "pipe",
      stderr: "pipe",
      env: {
        ...Bun.env,
        NODE_ENV: "test",
        AI_MODE: "disabled",
        WORKER_ENABLED: "false",
        JSON_DB_PATH: join(root, "db.json"),
        STORAGE_DIR: join(root, "storage"),
      },
    });
    if (child.exitCode !== 0) throw new Error(new TextDecoder().decode(child.stderr));
    expect(child.exitCode).toBe(0);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}, 60000);
