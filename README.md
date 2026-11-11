# Thai AI Study

A Thai/English study app that turns documents and photos into summaries,
flashcards, quizzes, and source-based chat.

## Start here

- [Code map and reading guide](docs/ARCHITECTURE.md)
- [Mobile setup](frontend/README.md) — Expo / React Native
- [API setup](backend/README.md) — Bun / Elysia
- [Google and LINE setup](docs/SOCIAL-LOGIN.md)
- [APK builds and CDN delivery](docs/APK-DELIVERY.md)

## Repository layout

| Directory | Responsibility |
| --- | --- |
| `frontend/app/` | Route names, navigation layouts, and redirects |
| `frontend/src/features/` | Screens, their styles, and feature-specific logic |
| `frontend/src/api/` | HTTP client, endpoint functions, and response types |
| `backend/src/routes/` | HTTP validation and request/response handling |
| `backend/src/services/` | Account, document, chat, and study operations |
| `backend/src/worker/` | Background document processing and generation |
| `backend/src/ai/` | Provider adapters, prompts, and output validation |
| `docs/` | Architecture, contracts, deployment, and operational notes |
| `tools/` | APK verification and delivery utilities |

The frontend and backend have separate dependencies and lockfiles. Run
`bun install --frozen-lockfile` and `bun run check` inside each directory.

This checkout uses JSON storage. Setting `DATABASE_URL` does not switch it to
PostgreSQL. See [storage details](docs/BACKEND-STORAGE.md) before applying changes
to the separately maintained PostgreSQL deployment.
