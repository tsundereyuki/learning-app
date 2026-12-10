> Historical reference: these direct OAuth routes have been removed. All current
> authentication uses Clerk; see [Clerk setup](../auth/clerk-setup.md).

# Google and LINE sign-in

The mobile app uses the system authentication browser. OAuth client secrets live
only on the backend. Both providers redirect to an HTTPS backend endpoint; the
backend returns a single-use, 60-second code to `thaistudy://auth/callback`.
The app redeems it with its private PKCE verifier. Session tokens are never in
redirect URLs. No frontend OAuth environment variables are needed.

## Backend configuration

Set these in the server's private environment, not in Git or `EXPO_PUBLIC_*`:

```dotenv
PUBLIC_BASE_URL=https://learning-app-api.rynni.cc
GOOGLE_CLIENT_ID=your-web-client-id.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=your-web-client-secret
LINE_CHANNEL_ID=your-line-login-channel-id
LINE_CHANNEL_SECRET=your-line-login-channel-secret
```

An unconfigured provider is disabled in the app. Restart the backend after setting
credentials and reopen the sign-in screen. Check availability with:

```bash
curl https://learning-app-api.rynni.cc/v1/auth/social/providers
```

Expected after configuring both: `{"google":true,"line":true}`.

## Create the Google client

1. Open [Google Cloud Console](https://console.cloud.google.com/), choose/create a
   project and configure Google Auth Platform branding, audience and consent.
2. Create an OAuth client with application type **Web application**. Codes are
   exchanged on the backend, so use the web client even for Android/iOS.
3. Add this exact **Authorized redirect URI**:
   `https://learning-app-api.rynni.cc/v1/auth/social/google/callback`.
4. Copy its client ID and secret into the backend variables above. Requested scopes
   are `openid profile email`; no Gmail or Drive access is requested.
5. During testing, add your Google accounts as test users in the consent/audience
   settings. Publish when ready for other users and complete any verification the
   console requires.

`thaistudy://auth/callback` is not the Google redirect URI. This browser flow does
not require an Android SHA certificate registration.
See [Google's web-server OAuth instructions](https://developers.google.com/identity/protocols/oauth2/web-server).

## Create the LINE channel

1. Open [LINE Developers Console](https://developers.line.biz/console/), create or
   select a provider, then create a **LINE Login** channel with **Web app** enabled.
2. Under LINE Login settings, register this exact **Callback URL**:
   `https://learning-app-api.rynni.cc/v1/auth/social/line/callback`.
3. Copy the channel ID and secret into the backend variables above.
4. While the channel is in development, use an account with an appropriate channel
   role to test. Publish the channel when ready for other users.

Only `openid profile` is requested. LINE email access approval is not needed;
accounts without email addresses are supported.
See [LINE Login integration](https://developers.line.biz/en/docs/line-login/integrate-line-login/)
and [LINE PKCE support](https://developers.line.biz/en/docs/line-login/integrate-pkce/).

## Database and deployment

This checkout's `backend/src/db/client.ts` is the JSON adapter. Your running server
has separately migrated to PostgreSQL: merge the new auth routes, services,
environment/error definitions and schema into that server branch; **keep its
PostgreSQL adapter and migration runner**. Replacing the deployed backend wholesale
with this checkout would restore the JSON adapter.

The additive migration is `backend/drizzle/0001_wild_malcolm_colcord.sql`. It adds
`social_identities`, `oauth_states`, and `oauth_codes` with foreign keys and a unique
provider/subject primary key. Use the deployed PostgreSQL migration runner, or apply
once against the intended database from the repository root:

```bash
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 --single-transaction \
  -f backend/drizzle/0001_wild_malcolm_colcord.sql
```

Do not run the SQL twice or against a database where these tables already exist.
The JSON adapter initializes the new collections on load without SQL migration.
Keep the database private: OAuth records contain temporary provider PKCE verifiers
and profile data. Expired records are cleaned when a new sign-in starts. Configure
reverse proxies to omit callback query strings from access logs.

Install a new APK/development build after adding the new native modules. Test the
installed app's `thaistudy` URI scheme; Expo Go uses its own scheme and is not the
supported end-to-end social login environment. The existing preview EAS profile
points at the production backend.
See [Expo authentication browser documentation](https://docs.expo.dev/versions/latest/sdk/webbrowser/).

## Account behavior

- Returning users are identified by the verified provider subject ID.
- A new social identity upgrades the authenticated guest in place, retaining study
  data, preferences and consent.
- Signing into an existing social account switches to that account. Guest data
  remains on the guest account; this does not merge existing accounts.
- A Google email already belonging to another account returns
  `SOCIAL_EMAIL_CONFLICT`. Use the original sign-in method. Matching email addresses
  do not automatically link accounts or reset passwords.
- Cancelling the browser or consent preserves the current session.
- State, nonce, issuer, audience, expiry, signature and PKCE are validated. Errors
  are sanitized. OAuth state expires after ten minutes; handoff codes are valid for
  one minute and can be redeemed only once.

## API

- `GET /v1/auth/social/providers`: `{ google: boolean, line: boolean }`.
- `POST /v1/auth/social/:provider/start`: `{ codeChallenge, state }` to
  `{ authorizationUrl }`. An optional guest bearer token binds a new account to
  that guest. Callers cannot choose redirect URLs.
- `GET /v1/auth/social/:provider/callback`: provider-facing HTTPS callback.
- `POST /v1/auth/social/exchange`: `{ code, codeVerifier }` to the same `{ user,
  tokens }` response as password login.

## Release checks

Automated tests use simulated providers and isolated storage. Before release,
configure real credentials and test both providers on installed Android/iOS builds:
new/returning account, guest upgrade, cancellation, email conflict, logout and
restart/session refresh. Live provider login cannot be verified until the console
apps and credentials exist.
