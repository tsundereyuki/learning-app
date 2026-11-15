# Clerk setup and rollout

The local app is linked to `app_3M5XiIhy9acyCOAaTaYEaS530JC`, Honey's Study App.
The installed SDK is `@clerk/expo` 4.16.1, compatible with Expo SDK 58.
Native API, Google, LINE, password, and email-code login were confirmed enabled
on its development instance during setup.

## Environment

Use the Clerk CLI to populate private development files after authenticating.
Run from `frontend/` and target the selected application explicitly.

```powershell
bunx clerk@latest env pull --app app_3M5XiIhy9acyCOAaTaYEaS530JC --instance dev --file .env
bunx clerk@latest env pull --app app_3M5XiIhy9acyCOAaTaYEaS530JC --instance dev --file ../backend/.env
```

Frontend application code uses `EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY`. Backend code
uses `CLERK_SECRET_KEY` and `CLERK_ISSUER`. The development issuer is
`https://relaxed-alien-3290.clerk.accounts.dev`. Set it explicitly in the backend
environment. `CLERK_AUTHORIZED_PARTIES` optionally supplies comma-separated
allowed token origins. Leave this empty for native sessions without an origin
claim. When configured, the verifier requires a matching origin claim.

Restart both servers after environment changes. The SDK's token cache uses
SecureStore. Secrets stay in private environment files. Frontend client code
must only reference the publishable key.

## Backend integration

- `GET /v1/auth/clerk/config` reports `{ "enabled": true }` when backend settings exist.
- `POST /v1/auth/clerk/exchange` accepts `{ "token": "Clerk session JWT" }` and returns
  the existing `{ user, tokens }` contract.
- An existing application bearer token proves ownership for guest upgrades or
  explicit account linking. An imported Clerk `externalId` identifies its original
  local UUID. An email match alone returns `SOCIAL_EMAIL_CONFLICT`.
- Application tokens issued through Clerk carry the Clerk session ID. Access
  verification and refresh rotation check that session through Clerk's Backend API.
  Clerk availability is therefore required for those operations.

The schema change is `backend/drizzle/0002_noisy_turbo.sql`. Apply it once with the
deployed PostgreSQL migration runner before enabling Clerk there. The local JSON
adapter discovers the new fields automatically. Retain the deployed PostgreSQL
adapter when merging these changes.

## Existing accounts

The import script defaults to a dry run and prints aggregate counts. It imports
registered email/password accounts with Argon2id digests, preserves UUIDs through
`externalId`, and reserves imported email addresses for verification. Review a
backup and target instance before applying imports on the production server.

```powershell
# From backend/
bun run scripts/import-clerk-users.ts
bun run scripts/import-clerk-users.ts --apply
```

Accounts already imported by external ID are skipped, so an interrupted run can
resume. Existing social-only accounts can sign in through the legacy option, then
open Settings and choose Connect Google, LINE, or email. Linking requires both
their current account session and a verified Clerk session.

## Mobile validation and production

The sign-in screen uses Clerk's hosted browser session and returns through the
existing `thaistudy://auth/callback` scheme. Browser cancellation preserves the
current application session. Installed APKs must include the native modules and
config plugin. Check session persistence after restarting the app.

Configure a production Clerk instance before production rollout. Register
`cc.rynni.studyapp` under Native applications, configure production Google and LINE
credentials with the callback URLs provided by Clerk, set the production issuer
and secret on the API server, and supply the production publishable key to the
Expo build environment. Local development keys are excluded from EAS archives.

Real provider round-trips and PostgreSQL imports require separate live validation.
Backend tests use simulated Clerk identities and sessions. The app's account-data
deletion currently removes its local backend account and data. Clerk identity
deletion must be handled in Clerk until a coordinated deletion workflow is added.
