import { expect, it } from "bun:test";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

it("preserves local identities and enforces Clerk session verification", () => {
  const root = mkdtempSync(join(tmpdir(), "study-clerk-"));
  try {
    const child = Bun.spawnSync({
      cmd: [Bun.which("bun")!, "run", "tests/helpers/clerk-auth-scenario.ts"],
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
        JWT_SECRET: "clerk-test-secret-at-least-32-characters",
        CLERK_SECRET_KEY: "sk_test_placeholder",
        CLERK_ISSUER: "https://clerk.test",
      },
    });
    if (child.exitCode !== 0) throw new Error(new TextDecoder().decode(child.stderr));
    expect(child.exitCode).toBe(0);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}, 30000);
