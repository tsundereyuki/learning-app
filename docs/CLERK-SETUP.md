# Clerk authentication

Clerk is the sole authentication provider. The app uses Clerk's hosted browser
flow for Google, LINE, email, verification, password recovery and account switching.
Clerk manages sessions and token renewal; the backend does not issue application
access or refresh tokens. Password, guest, direct social OAuth and token-exchange
routes have been removed. Existing legacy sign-in links redirect to Clerk.

Application: `app_3M5XiIhy9acyCOAaTaYEaS530JC` (Honey's Study App).
Production instance: `ins_3M8LAmdqMk8uqI3AHY6iZUiQRHJ`.
Production issuer: `https://clerk.mapleji.xyz`.
The installed SDK is `@clerk/expo` 4.16.1 with Expo SDK 58.

## Environment

Frontend requires `EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY` and
`EXPO_PUBLIC_API_URL=https://notespark.yuki.in.th`. Backend requires
`CLERK_SECRET_KEY` and `CLERK_ISSUER` from the same Clerk instance.
`CLERK_AUTHORIZED_PARTIES` optionally restricts the token origin (`azp`). Leave it
empty for native sessions without an origin claim. Never put a secret key in
an `EXPO_PUBLIC_` variable. Keep environment files private and ignored by Git.

Clerk CLI development keys can be restored with `bunx clerk@latest env pull`
using explicit `--app` and `--instance dev` arguments. Keep production keys
separate; retrieve them with `--instance prod --print` in your own terminal,
never a plain pull that would overwrite development configuration.

Restart Expo and the backend after changing environments. Local env files are
excluded from EAS archives. Supply the production publishable key in the EAS
build environment and the GitHub repository variable
`EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY` for the manual GitHub APK build.

## Request flow and data ownership

`ClerkProvider` is always mounted with Clerk's SecureStore-backed token cache.
The API client obtains a Clerk session token for each request; image requests use
the same credentials. There is no application refresh-token store or refresh
endpoint. Sign-out ends the Clerk session and clears account query caches.

The backend verifies the Clerk token signature and issuer, active session,
subject/session ownership, and banned/locked status. It then resolves the Clerk
user to a local UUID through `users.clerk_user_id`. First sign-in provisions the
local profile, while subsequent requests retain that UUID and its study records.
`GET /v1/me` returns that profile. `GET /v1/auth/clerk/config` reports availability.

Email equality alone never links accounts. A conflict returns
`SOCIAL_EMAIL_CONFLICT`; resolve it through the migration/import procedure.
A trusted Clerk `externalId` set through the Backend API can bind an existing
local account, including an explicitly migrated guest, without changing its UUID.
New anonymous guest sessions are no longer created.

## Production rollout

Clerk DNS, SSL, mail, and Google/LINE production credentials were verified complete.
Enable Native API and register `cc.rynni.studyapp` under Native applications for
installed builds. Both providers use the callback
`https://clerk.mapleji.xyz/v1/oauth_callback`.

Installed builds use `useHostedAuth`'s native defaults: Android returns to
`clerk://cc.rynni.studyapp.hosted-callback`, and iOS to
`cc.rynni.studyapp://callback`. The Clerk Expo plugin registers the Android intent
filter; Expo registers the iOS bundle identifier scheme. Rebuild and reinstall the
APK after changing native callback configuration. Expo Router maps these links to
`/auth/callback`; the Clerk SDK still receives the original URL and validates
PKCE/state before activating a session.

Only Expo Go uses Expo's redirect helper for an `exp://` callback. Development
and production currently allow `exp://192.168.1.39:8081/--/auth/callback` for Expo Go
testing. Update that exact allowlist entry when Metro's host/port changes. For Expo
Go over a USB cable (`bun run android:usb`, which runs `adb reverse tcp:8081 tcp:8081`
and `expo start --localhost`), the callback is `exp://127.0.0.1:8081/--/auth/callback`;
allowlist it in both instances as well. In development the app logs the exact
redirect URL (`Clerk Expo Go redirect URL: ...`) when sign-in starts. The old
`thaistudy://auth/callback` entry can remain for previously installed APKs. Browser
cancellation does not sign in a user.

Production was deployed with Docker Compose on 2026-11-15. The API runs with
`NODE_ENV=production` and `PUBLIC_BASE_URL=https://learning-app-api.rynni.cc`.
The additive migration
and import of one registered account completed successfully, preserving its local
UUID. API health, PostgreSQL schema/history, Clerk availability, missing-token
rejection, and removal of legacy routes were verified. Private backups and a
schema-compatible rollback image are retained on the server.

Deploy this backend before distributing the Clerk-only app. It replaces the old
HS256 token contract, so older APKs and existing application-token sessions must
sign in with the new app. The old login/refresh endpoints return 404.

This checkout uses JSON storage. The deployed PostgreSQL adapter and migration
runner must be retained. Apply `backend/drizzle/0002_noisy_turbo.sql` through that
runner if it has not already been applied. The deployed PostgreSQL checkout uses
its own `0001_social_login` and `0002_clerk_auth` migration history; do not replace
that journal with this checkout’s history. Its Clerk migration is already applied.
No storage adapter change or schema column drop is needed for this cutover.

## Existing accounts and deletion

Back up production data and import existing registered accounts into the intended
Clerk instance before cutover. `backend/scripts/import-clerk-users.ts` defaults to
a dry run; `--apply` imports supported Argon2id hashes and sets `externalId` to the
local UUID. It reserves email identifiers for verification and supports resuming.
It does not import guests or resolve pre-existing Clerk email conflicts. Those
require an administrator to establish ownership and assign the trusted mapping.
No live imports are performed by tests.

Account deletion requires `confirm: "DELETE"`, removes owned data/storage,
deletes the Clerk identity, then removes the local user. A cleanup failure before
identity deletion can be retried while signed in. Clerk and the database cannot
share a transaction: an interruption after identity deletion can leave a local
account record requiring administrator cleanup. The JSON adapter also lacks
multi-statement atomicity, so interrupted data deletion can be partial. Do not
re-import a deleted identity to recover from cleanup failures.

Tests simulate Clerk sessions, imports, revocation, conflicts and deletion. Actual
Google/LINE round trips and restart persistence still require device validation.
The deployed PostgreSQL migration, dump restore rehearsal, compatible rollback
image, and 73-test isolated PostgreSQL suite have passed.
