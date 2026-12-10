# NoteSpark mobile app (Expo / React Native)

This is the Expo/React Native app for **NoteSpark**. The project uses **Bun** as the package manager, **Biome** for lint/format (no ESLint/Prettier), and **TanStack Query** for server state.

## Prerequisites
- [Bun](https://bun.sh/) installed
- Node.js (compatible with the Expo SDK version in `package.json`)
- (Optional) Expo CLI / EAS CLI

## Getting started
```bash
bun install --frozen-lockfile
bun start        # start Expo dev server
bun run android  # run on Android
bun run ios      # run on iOS
```

## Scripts
```bash
bun run lint     # biome lint .
bun run format   # biome format --write .
bun run typecheck
bun run test     # Jest through the package script
```

## Quality gates (must pass)
```bash
bun run check
bun x expo export --platform ios --platform android --max-workers 2 --output-dir .expo/validation-bundle
```

## Environment
Set `EXPO_PUBLIC_API_URL` to point at the backend (defaults to `http://127.0.0.1:3000`). In an
Expo development build, a loopback host is automatically replaced with Metro's LAN host so a
physical phone can reach the backend. Explicit LAN and production URLs are never rewritten.
For the local backend on port 3000, development requests go through Metro's
`/__study_api` proxy so the phone only needs to reach the Expo port. The backend
must run on the same computer as Metro. `bun run test:dev` checks this proxy.

## Architecture highlights
- **Organization**: `app/` owns routes and layouts. Screens and styles live together under `src/features/<feature>/`. Start with the [code map](../docs/architecture/overview.md).
- **Auth**: Clerk hosted sign-in; `AuthProvider` restores the profile from the Clerk session and owns preferences, consent and sign-out. AI-processing consent is required before use.
- **i18n**: Thai default, English available. All user-visible strings go through `t()`. Error codes are mapped in `errors.*`.
- **Networking**: Axios client attaches the Clerk session token, normalizes every failure to `ApiError` (with a status-based code when the body is not a contract error), adds `Accept-Language` and `X-Request-Id`, and signs out on 401. Queries retry twice except for non-retryable 4xx and canceled requests. Multipart uploads do not set `Content-Type` manually.
- **Jobs**: TanStack Query polling with 1500ms → 4000ms backoff after 30s, stopping on terminal statuses.
- **UI**: shared primitives in `src/components/ui/`, theme tokens in `src/theme/`, icons through the `Icon` component (Material Community Icons), no emojis and no hard-coded user-visible strings.

## Documentation
- [Implementation notes](../docs/frontend/implementation-notes.md): architecture, flows, and implementation details
- [Contract notes](../docs/frontend/contract-notes.md): deviations from the API contract and backend constraints
- [Limitations](../docs/frontend/limitations.md): what was not verified in this environment
- [QA checklist](../docs/release/qa-checklist.md) and [Expo Go notes](../docs/release/expo-go-notes.md)
