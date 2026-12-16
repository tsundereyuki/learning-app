# NoteSpark

A Thai/English study app that turns documents and photos into summaries,
flashcards, quizzes, and source-grounded chat.

The repository holds two independent packages: an Expo / React Native mobile
app and a Bun / Elysia API with a background worker.

## Start here

- [Documentation index](docs/README.md)
- [Code map and reading guide](docs/architecture/overview.md)
- [Mobile app setup](frontend/README.md)
- [API setup](backend/README.md)
- [Clerk authentication](docs/auth/clerk-setup.md)
- [APK builds and delivery](docs/release/apk-delivery.md)

## Repository layout

| Path | Responsibility |
| --- | --- |
| `frontend/app/` | Expo Router routes, navigation layouts, and redirects |
| `frontend/src/features/` | Screens and feature-specific hooks, components, and logic |
| `frontend/src/components/ui/` | Shared UI primitives (buttons, cards, icons, states) |
| `frontend/src/theme/` | Design tokens, spacing, typography, and Paper theme |
| `frontend/src/api/` | HTTP client, error handling, endpoint functions, and types |
| `frontend/src/lib/` | Framework-free helpers (formatting, ids, network, haptics) |
| `frontend/src/i18n/` | Thai (default) and English translations |
| `frontend/tests/`, `frontend/__tests__/` | Unit, component, and flow tests (Jest) |
| `backend/src/routes/` | HTTP validation and request/response handling |
| `backend/src/services/` | Account, document, chat, and study operations |
| `backend/src/worker/` | Background document processing and generation |
| `backend/src/ai/` | Provider adapters, prompts, and output validation |
| `docs/` | Architecture, authentication, release, and archived notes |
| `tools/` | APK verification and delivery utilities (Python) |

## Development

The frontend and backend have separate dependencies and lockfiles. In each of
`frontend/` and `backend/`:

```bash
bun install --frozen-lockfile
bun run check   # Biome, TypeScript, and tests
```

Then start the API with `bun run dev` in `backend/` and the app with
`bun start` in `frontend/`. See each package README for environment variables.

## Storage

This checkout uses JSON storage. Setting `DATABASE_URL` does not switch it to
PostgreSQL. Read the [storage notes](docs/architecture/backend-storage.md)
before applying changes to the separately maintained PostgreSQL deployment.
