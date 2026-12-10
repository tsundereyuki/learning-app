# Code organization

## Mobile app

- `frontend/app/` defines Expo Router paths, navigation layouts, and redirects.
  Screen routes re-export implementations from `src/features/`; route URLs stay
  stable. Sign-in and registration wrappers select the shared form's mode.
- `src/features/` groups screens by product area. Each `NameScreen.tsx` sits next
  to its `NameScreen.styles.ts`. Shared controls stay in `src/components/ui/`.
- `src/features/auth/ClerkAccountScreen.tsx` opens Clerk's hosted sign-in/sign-up.
  `src/auth/AuthProvider.tsx` restores the local profile from the Clerk session and
  owns profile, preferences, consent and sign-out. Clerk's token cache persists
  its session; legacy application tokens and password forms have been removed.
- `src/api/` owns HTTP transport, error conversion and endpoint types. Screens
  depend on endpoint functions rather than constructing HTTP requests themselves.
- `src/theme/tokens.ts` is the palette and spacing source. `paperTheme.ts` composes
  it with React Native Paper. `useThemedStyles(factory, theme)` memoizes styles;
  keep factories at module scope so their identity is stable between renders.
- `src/components/ui/` contains reusable controls. Primary and secondary buttons
  share one implementation of loading, accessibility and press handling.

### Find a screen

| Feature directory | Screens and responsibilities |
| --- | --- |
| `auth/` | Sign-in, registration, and OAuth return screen |
| `onboarding/` | Welcome, language selection, and consent |
| `home/` | Dashboard |
| `library/` | Source and material lists |
| `capture/` | Camera and captured-image review |
| `sources/` | File import, source details, extracted text, and job polling |
| `materials/` | Generation options and generated content preview |
| `study/` | Quiz, flashcards, and session results |
| `chat/` | Conversation list and conversation messages |
| `history/` | Study history (shared by tab and standalone routes) |
| `settings/` | Account and app preferences |

Use `@/` imports for shared frontend modules and relative imports for files in the
same feature. Keep navigation setup in `app/`; add screen-specific components or
hooks to the owning feature as they become independently useful. Avoid importing
route modules into features. Tests can import routes to cover the public entry
points as well as the screen behavior.

## Backend

- `src/index.ts` owns process startup and shutdown. `src/app.ts` assembles the
  request pipeline; `src/plugins/openapi.ts` holds documentation metadata.
- `src/routes/` declares validation and HTTP contracts. `clerk-auth.ts` reports
  Clerk availability; protected routes use `plugins/auth.ts` to verify Clerk
  session tokens and resolve the local user.
- `src/services/clerk-gateway.ts` verifies issuer, signature, session ownership and
  user status through Clerk. `clerk-auth.ts` maps identities to existing UUIDs or
  provisions a local profile without email-only linking. `services/auth.ts` only
  formats the local profile response. Clerk owns authentication and token renewal.
- `src/config/env.ts` defines settings/defaults once in the schema, parses strings
  by the declared type, applies runtime-dependent defaults, then validates them.
  Existing integer/decimal coercion and boolean behavior are preserved.
- `src/lib/user-defaults.ts` shares initial profile values between account creation
  and database schema defaults.
- `src/db/client.ts` remains the public adapter entry point. Its JSON implementation
  is separated into `json/store.ts` (persistence, write serialization and rollback
  on failed writes), `table.ts` (metadata, defaults and serialization),
  `conditions.ts` (query matching), `queries.ts` (query builders) and `types.ts`.

This checkout uses the JSON adapter. Its `transaction` method executes a callback;
it does not provide a SQL transaction across multiple statements or enforce foreign
keys. The separately maintained PostgreSQL deployment must retain its own adapter,
constraints and migration runner while providing `getDb`, `schema` and
`checkDbHealth`. See [storage notes](backend-storage.md) and
[historical social login notes](../archive/social-login.md).

## Follow a request

- **Upload and extract:** `features/sources/ImportScreen.tsx` or
  `features/capture/CaptureReviewScreen.tsx` → `api/endpoints/sources.ts` → backend
  `routes/sources.ts` → `services/sources.ts` → queued job →
  `worker/handlers/sourceProcessing.ts`. `features/sources/useJob.ts` polls progress.
- **Generate material:** `features/materials/GenerateScreen.tsx` →
  `api/endpoints/materials.ts` → backend `routes/materials.ts` →
  `services/materials.ts` → `worker/handlers/generate.ts` → `ai/pipeline/`.
- **Sign in:** `features/auth/ClerkAccountScreen.tsx` → Clerk hosted auth →
  `auth/AuthProvider.tsx` → `GET /v1/me` with a Clerk session token → backend
  auth plugin → verified Clerk identity → local UUID/profile. Other API requests
  and source image requests also use Clerk session tokens.

Route handlers own HTTP validation, services own application operations, and
provider adapters own external AI protocols. Keep these boundaries when adding
features so UI changes do not require tracing through transport or storage code.

## Checks

Run `bun install --frozen-lockfile` inside each project before checking it.

```powershell
# backend/
bun run check

# frontend/
bun run check
bun x expo export --platform ios --platform android --max-workers 2 --output-dir .expo/validation-bundle
```

The frontend check runs Jest serially and uses its pinned local Expo Doctor so the
same commands work after a fresh dependency install. Dependencies are aligned with
the SDK 58 recommendations reported by Expo Doctor.

Tests exercise UI flows, provider verification, token replay protection and isolated
storage persistence/failure recovery. Native exports verify bundling; physical
device behavior and real provider sign-in still require installed app testing.
APK signing and CDN delivery remain documented in [APK delivery](../release/apk-delivery.md).
