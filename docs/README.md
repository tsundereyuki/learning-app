# Documentation

Project documentation for NoteSpark, grouped by topic. Package-specific setup
lives next to the code in [`frontend/README.md`](../frontend/README.md) and
[`backend/README.md`](../backend/README.md); backend design notes are in
[`backend/docs/`](../backend/docs).

## Architecture

- [Code map and reading guide](architecture/overview.md): where routes, screens,
  API calls, services, workers and AI providers live, and how a request flows
  through them.
- [Backend storage](architecture/backend-storage.md): the active JSON store and
  its relationship to the separate PostgreSQL deployment.

## Authentication

- [Clerk setup](auth/clerk-setup.md): hosted sign-in, keys, and rollout steps.
- [Clerk-only cutover](auth/clerk-migration.md): status of the migration from
  the legacy account system.

## Mobile app

- [Implementation notes](frontend/implementation-notes.md): app structure,
  flows, and design decisions.
- [Contract notes](frontend/contract-notes.md): deviations from the API
  contract and backend constraints found while building the app.
- [Limitations](frontend/limitations.md): what is not verified and known gaps.

## Release and QA

- [APK builds and delivery](release/apk-delivery.md): GitHub Actions builds,
  verification, and CDN publishing.
- [QA checklist](release/qa-checklist.md): pre-release validation.
- [Expo Go notes](release/expo-go-notes.md): what works in Expo Go and what
  needs a development build.

## Archive

Historical material kept for reference. It does not describe the current app.

- [Google and LINE direct sign-in](archive/social-login.md): replaced by Clerk.
- [`opencode-frontend.txt`](archive/opencode-frontend.txt) and
  [`opencode-backend.txt`](archive/opencode-backend.txt): the original build
  briefs, including the v1 shared API contract (Section 3). Later changes are
  recorded in the contract notes above and in
  [`backend/docs/CONTRACT-CHANGES.md`](../backend/docs/CONTRACT-CHANGES.md).
