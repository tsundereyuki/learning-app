# Code organization

## Mobile app

- `frontend/app/` defines Expo Router screens and navigation. Route URLs remain
  stable. Screen-specific layout factories are in `src/features/screens/`.
- `src/features/auth/AccountScreen.tsx` owns the shared email sign-in/registration
  form. The route files select its mode. The form retains the existing validation,
  localization, keyboard/autofill settings and social sign-in choices.
- `src/auth/AuthProvider.tsx` owns session state and account actions.
  `src/auth/session.ts` persists tokens for both sign-in and refresh rotation.
  `src/auth/socialLogin.ts` owns the native browser/PKCE exchange.
- `src/api/` owns HTTP transport, error conversion and endpoint types. Screens
  depend on endpoint functions rather than constructing HTTP requests themselves.
- `src/theme/tokens.ts` is the palette and spacing source. `paperTheme.ts` composes
  it with React Native Paper. `useThemedStyles(factory, theme)` memoizes styles;
  keep factories at module scope so their identity is stable between renders.
- `src/components/ui/` contains reusable controls. Primary and secondary buttons
  share one implementation of loading, accessibility and press handling.

Style factories were moved without changing their computed values. Literal style
arrays were flattened in application order, and earlier style objects were removed
only when later unconditional objects overrode every property. Dynamic styles and
conditional overrides remain in the screens.

## Backend

- `src/routes/` declares validation and HTTP contracts. Password/guest auth and
  social auth have separate route modules mounted by `src/app.ts`.
- `src/services/auth.ts` manages account creation, upgrades and password login.
  It inherits token issuance, verification, rotation and revocation from
  `src/services/auth-tokens.ts`; the public `authService` methods are unchanged.
- `src/services/social-auth.ts` manages OAuth state and single-use handoff codes.
  `social-providers.ts` owns the provider protocol and identity verification.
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
`checkDbHealth`. See [storage notes](BACKEND-STORAGE.md) and
[social login deployment](SOCIAL-LOGIN.md).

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
APK signing and CDN delivery remain documented in [APK delivery](APK-DELIVERY.md).
