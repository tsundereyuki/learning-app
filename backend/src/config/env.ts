import { type Static, Type } from "@sinclair/typebox";
import { Value } from "@sinclair/typebox/value";

export const EnvSchema = Type.Object({
  NODE_ENV: Type.Union(
    [Type.Literal("development"), Type.Literal("production"), Type.Literal("test")],
    { default: "development" },
  ),
  PORT: Type.Number({ default: 3000 }),
  PUBLIC_BASE_URL: Type.String({ default: "http://localhost:3000" }),
  DATABASE_URL: Type.Optional(Type.String()),
  JSON_DB_PATH: Type.String({ default: "./data/db.json" }),
  JWT_SECRET: Type.String({ minLength: 32 }),
  CLERK_SECRET_KEY: Type.Optional(Type.String()),
  CLERK_ISSUER: Type.Optional(Type.String()),
  CLERK_AUTHORIZED_PARTIES: Type.String({ default: "" }),
  ACCESS_TOKEN_TTL_SEC: Type.Number({ default: 900 }),
  REFRESH_TOKEN_TTL_DAYS: Type.Number({ default: 30 }),
  GOOGLE_CLIENT_ID: Type.Optional(Type.String()),
  GOOGLE_CLIENT_SECRET: Type.Optional(Type.String()),
  LINE_CHANNEL_ID: Type.Optional(Type.String()),
  LINE_CHANNEL_SECRET: Type.Optional(Type.String()),
  STORAGE_DIR: Type.String({ default: "/data/storage" }),
  DOCS_ENABLED: Type.Boolean({ default: true }),
  CORS_ORIGINS: Type.String({ default: "" }),
  CONSENT_VERSION: Type.String({ default: "2026-10-v1" }),

  // AI Mode
  AI_MODE: Type.Union([Type.Literal("live"), Type.Literal("fixture"), Type.Literal("disabled")], {
    default: "live",
  }),

  // Nemotron
  NEMOTRON_BASE_URL: Type.Optional(Type.String()),
  NEMOTRON_API_KEY: Type.Optional(Type.String()),
  NEMOTRON_MODEL: Type.String({ default: "nemotron-3-nano-omni-30b-a3b-reasoning" }),
  NEMOTRON_TIMEOUT_MS: Type.Number({ default: 90000 }),
  NEMOTRON_MAX_OUTPUT_TOKENS: Type.Number({ default: 8192 }),
  NEMOTRON_REASONING: Type.Optional(Type.String()),

  // Gemini
  GEMINI_API_KEY: Type.Optional(Type.String()),
  GEMINI_MODEL: Type.Optional(Type.String()),
  GEMINI_TIMEOUT_MS: Type.Number({ default: 90000 }),
  GEMINI_THINKING_LEVEL: Type.Optional(Type.String()),

  // Content generation fallback (uses NEMOTRON_API_KEY when no separate key is set).
  NEMOTRON_GENERATION_BASE_URL: Type.String({ default: "https://integrate.api.nvidia.com/v1" }),
  NEMOTRON_GENERATION_API_KEY: Type.Optional(Type.String()),
  NEMOTRON_GENERATION_MODEL: Type.String({ default: "nvidia/nemotron-3.5-lightning-30b-a3b" }),
  GENERATION_PRIMARY_TIMEOUT_MS: Type.Number({ default: 30000, minimum: 1 }),
  NEMOTRON_GENERATION_TIMEOUT_MS: Type.Number({ default: 60000, minimum: 1 }),

  // Limits
  MAX_IMAGE_BYTES: Type.Number({ default: 10 * 1024 * 1024 }),
  MAX_DOCUMENT_BYTES: Type.Number({ default: 25 * 1024 * 1024 }),
  MAX_IMAGES_PER_SOURCE: Type.Number({ default: 10 }),
  MAX_PDF_PAGES: Type.Number({ default: 100 }),
  OCR_PAGE_CAP: Type.Number({ default: 40 }),
  MAX_EXTRACTED_CHARS: Type.Number({ default: 1500000 }),
  MAX_GENERATIONS_PER_DAY: Type.Number({ default: 30 }),
  MAX_CHAT_MESSAGES_PER_DAY: Type.Number({ default: 200 }),
  RATE_LIMIT_GENERAL_PER_MIN: Type.Number({ default: 120 }),
  RATE_LIMIT_AUTH_PER_MIN: Type.Number({ default: 10 }),
  CHUNK_TARGET_CHARS: Type.Number({ default: 3500 }),
  CHUNK_OVERLAP_CHARS: Type.Number({ default: 300 }),
  DIRECT_CONTEXT_CHAR_BUDGET: Type.Number({ default: 60000 }),
  WORKER_ENABLED: Type.Boolean({ default: true }),
  WORKER_CONCURRENCY: Type.Number({ default: 2 }),
});

export type Env = Static<typeof EnvSchema>;

export function loadEnv(rawEnv: Record<string, string | undefined> = process.env): Env {
  const parsed: Record<string, unknown> = Object.fromEntries(
    Object.entries(EnvSchema.properties).map(([key, definition]) => [
      key,
      parseEnvValue(key, definition, rawEnv[key]),
    ]),
  );
  // Runtime-dependent defaults cannot live in the static schema.
  parsed.JWT_SECRET =
    rawEnv.JWT_SECRET ||
    (rawEnv.NODE_ENV === "test" ? "test-secret-at-least-32-characters-long!!" : "");
  parsed.STORAGE_DIR =
    rawEnv.STORAGE_DIR ||
    (rawEnv.NODE_ENV === "test" ? "/tmp/thaistudy-storage" : "./data/storage");
  parsed.DOCS_ENABLED =
    rawEnv.DOCS_ENABLED !== undefined
      ? rawEnv.DOCS_ENABLED === "true"
      : rawEnv.NODE_ENV !== "production";

  const errors = [...Value.Errors(EnvSchema, parsed)];
  if (errors.length > 0) {
    const errorMsgs = errors.map((e) => `  - ${e.path.replace(/^\//, "")}: ${e.message}`);
    throw new Error(`Environment configuration invalid:\n${errorMsgs.join("\n")}`);
  }

  if (parsed.AI_MODE === "fixture" && parsed.NODE_ENV === "production") {
    throw new Error("AI_MODE=fixture is forbidden when NODE_ENV=production");
  }

  return parsed as Env;
}

// Preserve the established coercion rules while taking defaults from one schema.
function parseEnvValue(
  key: string,
  definition: { type?: string; default?: unknown },
  raw: string | undefined,
): unknown {
  if (definition.type === "boolean") return raw === undefined ? definition.default : raw === "true";
  if (!raw) return definition.default;
  if (definition.type === "number") {
    return key === "GENERATION_PRIMARY_TIMEOUT_MS" || key === "NEMOTRON_GENERATION_TIMEOUT_MS"
      ? Number(raw)
      : Number.parseInt(raw, 10);
  }
  return raw;
}

export const env = loadEnv();
