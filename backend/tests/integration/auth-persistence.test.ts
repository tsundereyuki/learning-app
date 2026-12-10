import { describe, expect, it } from "bun:test";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";

// Each step runs in a fresh Bun process; allow for cold module loading on busy machines.
const SPAWN_TEST_TIMEOUT_MS = 60_000;

function isolatedStore(...steps: string[]) {
  const root = mkdtempSync(join(tmpdir(), "thaistudy-auth-"));
  if (dirname(resolve(root)) !== resolve(tmpdir())) throw new Error("Unexpected test directory");
  try {
    for (const step of steps) {
      const process = Bun.spawnSync({
        cmd: [
          Bun.which("bun")!,
          "-e",
          `
          import assert from "node:assert/strict";
          import { writeFile, unlink, readFile } from "node:fs/promises";
          import { dirname } from "node:path";
          import { getDb, schema, checkDbHealth } from "./src/db/client.ts";
          import { ClerkAuthService } from "./src/services/clerk-auth.ts";
          const service = new ClerkAuthService(async (token) => ({
            id: token, sessionId: "sess_test", externalId: null,
            email: token + "@example.test", displayName: "Learner",
          }));
          ${step}
        `,
        ],
        cwd: resolve(import.meta.dir, "../.."),
        env: {
          ...Bun.env,
          NODE_ENV: "test",
          AI_MODE: "disabled",
          JSON_DB_PATH: join(root, "data", "db.json"),
          STORAGE_DIR: join(root, "storage"),
        },
        stdout: "pipe",
        stderr: "pipe",
      });
      if (process.exitCode !== 0) {
        throw new Error(new TextDecoder().decode(process.stderr));
      }
      expect(process.exitCode).toBe(0);
    }
  } finally {
    // Only delete the unique temporary directory allocated for this test.
    rmSync(root, { recursive: true, force: true });
  }
}

describe("Clerk account mapping persistence", () => {
  it(
    "rolls back failed writes and allows retry",
    () => {
      isolatedStore(`
      await getDb().select().from(schema.users);
      await writeFile(dirname(Bun.env.JSON_DB_PATH), "block database directory");
      assert.equal(await checkDbHealth(), false);
      await assert.rejects(service.authenticate("user_retry"));
      assert.equal((await getDb().select().from(schema.users)).length, 0);
      await unlink(dirname(Bun.env.JSON_DB_PATH));
      const user = await service.authenticate("user_retry");
      assert.equal(user.clerkUserId, "user_retry");
      assert.equal(await checkDbHealth(), true);
      assert.equal(JSON.parse(await readFile(Bun.env.JSON_DB_PATH, "utf8")).users.length, 1);
    `);
    },
    SPAWN_TEST_TIMEOUT_MS,
  );
  it(
    "keeps local UUIDs and consent across process restarts",
    () => {
      isolatedStore(
        `
      const user = await service.authenticate("user_member");
      const { eq } = await import("drizzle-orm");
      await getDb().update(schema.users).set({ consentVersion: "persisted-consent" }).where(eq(schema.users.id, user.id));
      const again = await service.authenticate("user_member");
      assert.equal(again.id, user.id);
      `,
        `
      const before = (await getDb().select().from(schema.users))[0];
      const user = await service.authenticate("user_member");
      assert.equal(user.id, before.id);
      assert.equal(user.consentVersion, "persisted-consent");
      assert.equal((await getDb().select().from(schema.users)).length, 1);
      `,
      );
    },
    SPAWN_TEST_TIMEOUT_MS,
  );
});
