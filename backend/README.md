# Thai AI Study - Backend API

ElysiaJS + Bun API for accounts, sources, generated materials, study sessions, and chat.

## Read the code

1. `src/index.ts` starts the server, housekeeping, and worker.
2. `src/app.ts` assembles middleware and routes; `src/plugins/openapi.ts` holds API documentation metadata.
3. `src/routes/` validates requests and calls `src/services/` for application operations.
4. `src/worker/loop.ts` runs queued jobs; its `handlers/` use `src/processing/` and `src/ai/` for extraction and generation.
5. `src/db/client.ts` exposes storage; `src/db/json/` implements this checkout's adapter. `src/storage/` handles uploaded files.

See the [code map](../docs/ARCHITECTURE.md) and [Google/LINE setup](../docs/SOCIAL-LOGIN.md).

## Storage in this checkout

The active adapter uses JSON. `JSON_DB_PATH` selects the data file, and
`STORAGE_DIR` selects uploaded-file storage. Setting `DATABASE_URL` does not
activate PostgreSQL. `bun run db:migrate` initializes the JSON store; it does not
apply SQL migrations. The separately maintained PostgreSQL deployment must retain
its own adapter and migration runner when integrating changes. See
[storage notes](../docs/BACKEND-STORAGE.md).

## Prerequisites
- [Bun](https://bun.sh/) 1.2+ (or Docker Compose)

## Quick Start (Docker Compose)
1. For a new checkout, copy the environment template (preserve an existing `.env`):
   ```bash
   cp .env.example .env
   ```
2. Generate a secure JWT secret:
   ```bash
   openssl rand -base64 48
   ```
   Paste the generated secret into `JWT_SECRET` in `.env`.
3. Add AI provider credentials in `.env`:
   - Configure generation and OCR settings using `.env.example`; `src/config/env.ts` defines supported settings and defaults.
   - Use `AI_MODE=fixture` for development without provider credentials. Fixture mode is forbidden in production.
   - Keep secrets in backend environment variables, outside source control and frontend configuration.
4. Start with Docker Compose:
   ```bash
   docker compose up -d --build
   ```
5. Check health:
   ```bash
   curl -fsS http://localhost:3000/health
   curl -fsS http://localhost:3000/ready
   ```
6. Open Swagger API documentation:
   [http://localhost:3000/docs](http://localhost:3000/docs)

## Local Development (Bun directly)
1. Install dependencies:
   ```bash
   bun install --frozen-lockfile
   ```
2. Configure `.env` as above, then initialize this checkout's JSON store:
   ```bash
   bun run db:migrate
   ```
3. Start the dev server:
   ```bash
   bun run dev
   ```

## Testing & Quality Gates
```bash
bun run check       # runs Biome check, TypeScript check, and bun test
bun test            # runs all unit & integration tests
bun run lint        # runs Biome linter
bun run format      # formats code with Biome
```
