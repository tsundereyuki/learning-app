# Clerk-only cutover

Status: Clerk-only authentication was deployed to the PostgreSQL Docker Compose
backend on 2026-11-15. One existing registered account was imported with its UUID
preserved. Server checks pass; physical-device sign-in remains to be verified.
See [setup and rollout](clerk-setup.md).

- The Expo app uses hosted authentication, Clerk's token cache, session tokens and
  sign-out. It no longer creates guests or exposes legacy email/password/social
  login forms. Existing legacy URLs redirect to Clerk sign-in.
- The backend accepts only verified Clerk session tokens. The old password,
  guest, direct Google/LINE, token exchange, refresh and logout routes are removed.
- Local UUIDs continue to own profiles, consent and study data. Unique
  `clerk_user_id` mappings and trusted Backend API `externalId` values preserve
  those UUIDs. Matching emails never prove ownership.
- Existing password accounts can be imported using the dry-run-first import
  script. Existing social accounts and guests require an administrator-verified
  mapping when they have not been imported. Old sessions cannot log in or link
  themselves through the retired API.
- Account deletion now includes Clerk identity deletion. The cross-service
  operation is not atomic; interrupted cleanup may need administrator recovery.

Before rollout, back up and inspect the deployed PostgreSQL schema, retain its
adapter and migration runner, apply the additive Clerk schema migration, resolve
import conflicts, configure matching production keys and deploy the backend.
Then distribute the updated app and verify both providers on devices. Older APKs
using the retired token contract will require an update. Rollback requires
restoring compatible application/backend versions together; do not drop legacy
columns or mappings during the cutover.
