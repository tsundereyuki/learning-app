# Proposed Clerk migration

Status: staged integration implemented locally. Production import and deployment
are pending validation against the PostgreSQL server.

Target application: `app_3M5XiIhy9acyCOAaTaYEaS530JC`.

## Current integration

The Expo app uses `AuthProvider`, SecureStore, backend-issued HS256 access tokens,
and rotating refresh tokens. Backend middleware resolves the token subject to a
local user UUID. Study content, preferences, and consent belong to that UUID.
Password registration hashes with Argon2id. Social identities map a Google or LINE
subject to a local user UUID. Guests can upgrade in place.

This checkout uses the JSON adapter. The separately maintained PostgreSQL server
must be assessed against its own schema before applying migrations or importing
production users. Production records and Clerk application configuration have
not been inspected during this assessment.

## Proposed implementation

The initial implementation uses `POST /v1/auth/clerk/exchange` to verify a Clerk
session and issue the existing application token format. It adds a unique
`users.clerk_user_id` mapping and `refresh_tokens.clerk_session_id`. Clerk-backed
access checks and refresh rotation verify that the Clerk session remains active.
The existing API transport and protected routes continue through that token path.
Direct Clerk bearer-token authentication described below is a possible later
cutover, rather than part of this first stage.

The mobile sign-in screen opens Clerk's hosted flow for configured Google, LINE,
and email strategies, including verification and password recovery. The legacy
sign-in screen remains available. Registered users can connect their existing
account from Settings after authenticating with their original method. Existing
social subjects remain in local storage. They require explicit authenticated
linking before use through Clerk, unless a trusted imported external ID maps them.

1. Link the Expo project to the selected Clerk application after host-terminal
   authentication. Install the current Expo SDK generation and enable Native API.
   Adapt the existing Thai/English auth screens to Clerk custom flows. Configure
   Google and LINE connections in the selected application.
2. Add a unique, server-managed mapping from Clerk user ID to local user UUID.
   Keep study records attached to their current UUID. Use the local UUID as the
   Clerk `externalId` for imported accounts. Authorize API access through a
   verified Clerk session token and the stored mapping.
3. Prepare an idempotent, resumable Backend API import with a dry-run report.
   Import eligible registered users with their Argon2id password digest and
   `passwordHasher: "argon2id"`. Validate representative digest parameters before
   importing. Preserve email verification status explicitly, since Clerk imports
   default to verified identifiers. Resolve duplicates before writing. Import
   production users only into the intended production instance after a backup.
4. Keep guest sessions on the existing backend. Upgrading a guest requires both
   a verified Clerk identity and the authenticated guest session. Bind the Clerk
   identity to the guest UUID atomically. If that identity already belongs to
   another account, sign into that account and leave guest data available on its
   original account. Never overwrite another account's mapping.
5. Preserve existing Google/LINE subject mappings. Reuse the existing provider
   applications where possible, with Clerk's callback URLs registered alongside
   the existing callbacks during rollout. Verify provider subjects through
   Clerk's server API before associating a returning social account. When subject
   continuity cannot be established, require explicit proof through the existing
   account and Clerk session. Email equality alone must not attach study data to
   a new Clerk identity. Test LINE accounts without email separately and verify
   that Clerk's connection/account-linking settings support the intended behavior.
6. Add explicitly configured Clerk token verification to protected API routes
   alongside legacy token verification during rollout. Validate signing keys,
   issuer, expiry, and applicable audience/authorized-party restrictions. Resolve
   users from verified identity mappings. Select the verifier using trusted server
   configuration and enforce validation before trusting any token claims.
7. Teach the mobile API client to obtain fresh Clerk tokens for Clerk sessions.
   Retain legacy refresh handling for existing sessions and guests. Sign-out must
   clear the active session and account-specific cached data. Keep consent checks
   and server-side resource ownership checks in both authentication paths.

## Rollout and rollback

Deploy additive backend changes first, then test the selected development Clerk
instance with development builds. Verify existing password login, new and
returning Google/LINE accounts, guest upgrades, account conflicts, cancellation,
restart, refresh, logout, deletion, and cross-user access denial.

Enable Clerk for new app builds after backend readiness. Legacy APKs continue to
use the existing endpoints during the migration period. Existing sessions are
not transferable to Clerk automatically. Users establish a Clerk session on their
next Clerk sign-in, while legacy sessions expire or are revoked under the old
system. Record completion per account and reconcile imports before retiring
legacy authentication in a separately approved cutover.

Retain the legacy paths and local user mappings during the rollout for rollback.
Accounts created only in Clerk can continue through the Clerk path until an
explicit fallback strategy is provided. A feature flag alone cannot turn those
accounts into legacy password accounts.

## Required user actions

- Review the staged integration before production deployment.
- Authenticate the Clerk CLI in the host terminal using `bunx clerk@latest auth login`.
- Enable Native API and Google/LINE in the selected application. Production OAuth
  connections require the provider credentials and the callback URLs shown by Clerk.
- Confirm the production PostgreSQL branch and deployment configuration before
  production imports or deployment.

## References

- [Expo setup](https://clerk.com/docs/expo/getting-started/quickstart)
- [Migration overview](https://clerk.com/docs/guides/development/migrating/overview)
- [Backend user import fields](https://clerk.com/docs/reference/backend/user/create-user)
- [LINE connection setup](https://clerk.com/docs/guides/configure/auth-strategies/social-connections/line)
