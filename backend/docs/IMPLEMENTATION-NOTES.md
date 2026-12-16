# Backend Implementation Notes

## Architecture Overview
- Bun 1.4+ runtime and ElysiaJS 1.4+ REST API.
- Drizzle-style schema with a JSON file storage adapter in this checkout (see `../docs/BACKEND-STORAGE.md`).
- TypeBox schemas as single source of truth for request/response validation, OpenAPI spec generation, and AI output validation.
- Database-backed job queue with leasing for asynchronous background jobs.
- Local disk storage abstraction using server-generated keys (`users/<userId>/sources/<sourceId>/<uuid>.<ext>`).
- Dual AI provider architecture: Nemotron (OpenAI-compatible) for document vision OCR, Gemini for structured educational content generation.
- BM25 chunk retrieval with Intl.Segmenter Thai word segmentation for study chat.
- Clerk session tokens for authentication; legacy guest and imported accounts keep their local IDs.
- Leitner spaced repetition with 5 boxes for flashcards.

## Project Structure
- `src/config/`: Environment validation.
- `src/db/`: Drizzle schema and client.
- `src/plugins/`: Error mapping, auth, request ID, security headers, access log, rate limiting, OpenAPI.
- `src/routes/`: Route controllers matching contract v1; `schemas.ts` holds shared request schemas.
- `src/services/`: Core business logic with user isolation.
- `src/ai/`: Providers (Nemotron, Gemini, Fake), prompts, schemas, parsing and post-processing pipeline.
- `src/processing/`: Magic-byte sniffing, sharp image normalization, PDF/DOCX parsing, chunker, retrieval.
- `src/worker/`: Async job queue worker and task handlers.
- `src/storage/`: Local disk storage provider.
- `src/lib/`: Errors, IDs, hashing, logging.
