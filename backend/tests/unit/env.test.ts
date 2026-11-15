import { describe, expect, it } from "bun:test";
import { loadEnv } from "../../src/config/env.ts";

describe("Environment Validation", () => {
  it("keeps runtime defaults and explicit provider settings", () => {
    const test = loadEnv({ NODE_ENV: "test" });
    expect(test.STORAGE_DIR).toBe("/tmp/thaistudy-storage");
    expect(test.DOCS_ENABLED).toBe(true);
    const production = loadEnv({
      NODE_ENV: "production",
      CLERK_SECRET_KEY: "sk_live_placeholder",
      CLERK_ISSUER: "https://clerk.mapleji.xyz",
    });
    expect(production.DOCS_ENABLED).toBe(false);
    expect(production.STORAGE_DIR).toBe("./data/storage");
    expect(production.CLERK_ISSUER).toBe("https://clerk.mapleji.xyz");
  });

  it("preserves numeric coercion, boolean overrides and invalid-number validation", () => {
    const parsed = loadEnv({
      NODE_ENV: "test",
      PORT: "3001.5",
      WORKER_ENABLED: "false",
      DOCS_ENABLED: "true",
      GENERATION_PRIMARY_TIMEOUT_MS: "1234.5",
    });
    expect(parsed.PORT).toBe(3001);
    expect(parsed.GENERATION_PRIMARY_TIMEOUT_MS).toBe(1234.5);
    expect(parsed.WORKER_ENABLED).toBe(false);
    expect(parsed.DOCS_ENABLED).toBe(true);
    expect(() => loadEnv({ NODE_ENV: "test", PORT: "invalid" })).toThrow(/PORT/);
  });
  it("loads valid env with defaults", () => {
    const valid = {
      DATABASE_URL: "postgres://user:pass@localhost:5432/db",
    };
    const env = loadEnv(valid);
    expect(env.PORT).toBe(3000);
    expect(env.AI_MODE).toBe("live");
    expect(env.CHUNK_TARGET_CHARS).toBe(3500);
  });

  it("no longer requires a local JWT signing secret", () => {
    expect(loadEnv({ NODE_ENV: "development", JWT_SECRET: "" }).NODE_ENV).toBe("development");
  });

  it("rejects fixture mode in production", () => {
    expect(() => {
      loadEnv({
        NODE_ENV: "production",
        DATABASE_URL: "postgres://user:pass@localhost:5432/db",
        AI_MODE: "fixture",
      });
    }).toThrow(/AI_MODE=fixture is forbidden when NODE_ENV=production/);
  });
});
