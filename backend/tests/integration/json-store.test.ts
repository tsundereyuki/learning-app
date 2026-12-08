import { expect, it } from "bun:test";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

// Runs in a child process so the store points at an isolated temporary file.
const scenario = `
import assert from "node:assert/strict";
import { desc, eq } from "drizzle-orm";
import { getDb, schema } from "./src/db/client.ts";
import { materialService } from "./src/services/materials.ts";
const db = getDb();
const [user] = await db.insert(schema.users).values({ clerkUserId: "user_store" }).returning();
const [source] = await db.insert(schema.sources).values({
  userId: user.id, title: "S", kind: "txt", originalFilenames: ["a.txt"],
  sizeBytes: 1, pageCount: 1, fileCount: 1, contentHash: "h",
}).returning();
await db.insert(schema.sourceChunks).values({ sourceId: source.id, idx: 0, text: "t", charCount: 1 });
const [conversation] = await db.insert(schema.conversations).values({ userId: user.id, sourceId: source.id }).returning();
await db.insert(schema.messages).values({ conversationId: conversation.id, userId: user.id, role: "user", content: "hi" });
const base = Date.parse("2026-01-01T00:00:00Z");
for (let i = 0; i < 5; i++) {
  await db.insert(schema.materials).values({
    userId: user.id, sourceId: source.id, type: "quiz", title: "M" + i,
    content: { questions: [] }, generatedBy: {}, createdAt: new Date(base + i * 1000),
  });
}
const [material] = await db.select().from(schema.materials).orderBy(desc(schema.materials.createdAt)).limit(1);
const [session] = await db.insert(schema.studySessions).values({ userId: user.id, materialId: material.id, mode: "quiz", itemsTotal: 1 }).returning();
await db.insert(schema.studyAnswers).values({ sessionId: session.id, itemId: "q1" });

// Pagination returns every item exactly once.
const seen = [];
let cursor;
do {
  const page = await materialService.listMaterials({ userId: user.id, limit: 2, cursor });
  seen.push(...page.items.map((item) => item.title));
  cursor = page.nextCursor ?? undefined;
} while (cursor);
assert.deepEqual(seen, ["M4", "M3", "M2", "M1", "M0"]);

// Deleting a material cascades to its sessions and answers.
await db.delete(schema.materials).where(eq(schema.materials.id, material.id));
assert.equal((await db.select().from(schema.studySessions)).length, 0);
assert.equal((await db.select().from(schema.studyAnswers)).length, 0);

// Deleting a source cascades to chunks and conversations (and their messages), nulls materials.
await db.delete(schema.sources).where(eq(schema.sources.id, source.id));
assert.equal((await db.select().from(schema.sourceChunks)).length, 0);
assert.equal((await db.select().from(schema.conversations)).length, 0);
assert.equal((await db.select().from(schema.messages)).length, 0);
const remaining = await db.select().from(schema.materials);
assert.equal(remaining.length, 4);
assert.ok(remaining.every((m) => m.sourceId === null));
`;

it("paginates without skipping rows and mirrors foreign key delete actions", () => {
  const root = mkdtempSync(join(tmpdir(), "study-json-store-"));
  try {
    const child = Bun.spawnSync({
      cmd: [Bun.which("bun")!, "-e", scenario],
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
}, 30000);
