import { expect, it } from "bun:test";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";

it("verifies social login, guest upgrades, provider validation and replay protection in isolated storage", () => {
  const root = mkdtempSync(join(tmpdir(), "thaistudy-social-"));
  if (dirname(resolve(root)) !== resolve(tmpdir())) throw new Error("Unexpected test directory");
  try {
    const child = Bun.spawnSync({
      cmd: [Bun.which("bun")!, "run", "tests/helpers/social-auth-scenario.ts"],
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
        JWT_SECRET: "social-auth-isolated-test-secret-32-chars",
        PUBLIC_BASE_URL: "https://learning-app-api.rynni.cc",
        GOOGLE_CLIENT_ID: "google-client",
        GOOGLE_CLIENT_SECRET: "google-test-secret",
        LINE_CHANNEL_ID: "line-channel",
        LINE_CHANNEL_SECRET: "line-test-secret",
        RATE_LIMIT_AUTH_PER_MIN: "1000",
      },
    });
    if (child.exitCode !== 0) throw new Error(new TextDecoder().decode(child.stderr));
    expect(child.exitCode).toBe(0);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}, 30_000);
