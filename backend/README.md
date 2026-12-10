# NoteSpark Backend API

Bun + ElysiaJS API for NoteSpark: accounts (Clerk), uploaded sources, AI-generated study
materials, study sessions and tutor chat.

## Code map

| Path | Responsibility |
| --- | --- |
| `src/index.ts` | Process entry: starts the HTTP server, hourly housekeeping and the job worker; graceful shutdown. |
| `src/app.ts` | Assembles cross-cutting plugins and mounts the route modules (`createServerApp`). |
| `src/config/env.ts` | Typed, validated environment configuration and defaults. |
| `src/plugins/` | Request ID, security headers, access log, CORS, rate limiting, error mapping, Clerk auth, OpenAPI. |
| `src/routes/` | HTTP controllers: request validation, status codes, idempotency; `schemas.ts` holds shared request schemas. |
| `src/services/` | Application logic with per-user isolation. |
| `src/worker/` | Database-backed job queue; `handlers/` use `src/processing/` and `src/ai/`. |
| `src/db/` | Schema and the JSON storage adapter. `src/storage/` stores uploaded files. |
| `src/lib/` | Errors, IDs, hashing, logging and small utilities. |

See also the repository-level [architecture notes](../docs/ARCHITECTURE.md),
[Clerk setup](../docs/CLERK-SETUP.md) and [storage notes](../docs/BACKEND-STORAGE.md).

## HTTP conventions

- All application endpoints live under `/v1`. `GET /health`, `GET /ready`, `GET /v1/meta` and
  `GET /v1/auth/clerk/config` are public; everything else needs `Authorization: Bearer <Clerk session token>`.
- Errors always use one shape, with a stable `code` and a message localized from
  `Accept-Language` (Thai by default, English for `en*`):
  ```json
  { "error": { "code": "VALIDATION_ERROR", "message": "...", "retryable": false, "requestId": "...", "details": { "fields": [{ "path": "/title", "message": "..." }] } } }
  ```
  Codes and HTTP statuses are defined in `src/lib/errors.ts`. Malformed JSON returns 400,
  schema violations 422, unknown routes 404.
- Every response carries `X-Request-Id` (a client-supplied UUID is kept, otherwise one is generated).
- `POST /v1/sources`, `POST /v1/materials` and `POST /v1/conversations/:id/messages` require an
  `Idempotency-Key` UUID header. Retries with the same key and body replay the stored response;
  the same key with a different body returns `IDEMPOTENCY_KEY_REUSED`.
- List endpoints use cursor pagination: `?limit=<n>&cursor=<nextCursor>`; responses are
  `{ items, nextCursor }`, and pages are capped at 50 items.
- Rate limiting is per client address and per minute (`RATE_LIMIT_GENERAL_PER_MIN`,
  `RATE_LIMIT_AUTH_PER_MIN`). Responses include `RateLimit-Limit/Remaining/Reset`; a 429 includes
  `Retry-After`. Set `TRUST_PROXY=true` only when a reverse proxy sets `X-Forwarded-For`.
- CORS: `CORS_ORIGINS` is a comma-separated allow-list; empty allows any origin. Credentials
  (cookies) are never allowed, since authentication uses the bearer header.
- Swagger UI is served at `/docs` (OpenAPI JSON at `/docs/json`) unless `DOCS_ENABLED=false`;
  it is off by default in production.

## Storage in this checkout

The active adapter uses JSON. `JSON_DB_PATH` selects the data file, and `STORAGE_DIR` selects
uploaded-file storage. Setting `DATABASE_URL` does not activate PostgreSQL. `bun run db:migrate`
initializes the JSON store; it does not apply SQL migrations.

## Quick start (Docker Compose)

1. Copy the environment template for a new checkout (keep an existing `.env`):
   ```bash
   cp .env.example .env
   ```
2. Fill in `CLERK_SECRET_KEY` and `CLERK_ISSUER` (see `../docs/CLERK-SETUP.md`) and the AI provider
   keys. `AI_MODE=fixture` runs without provider credentials for development; it is refused in
   production. Keep secrets in backend environment variables only.
3. Start and check health:
   ```bash
   docker compose up -d --build
   curl -fsS http://localhost:3000/health
   curl -fsS http://localhost:3000/ready
   ```

## Local development

```bash
bun install --frozen-lockfile
bun run db:migrate   # initialize the JSON store
bun run dev          # watch mode on PORT (default 3000)
```

## Quality gates

```bash
bun run check              # Biome, TypeScript and the full test suite
bun test                   # unit and integration tests
bun run lint               # Biome lint only
bun run format             # format with Biome
bun run verify:providers   # live smoke test of the configured AI providers
```
