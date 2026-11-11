import assert from "node:assert/strict";
import { and, eq } from "drizzle-orm";
import { SignJWT, exportJWK, generateKeyPair } from "jose";
import { createServerApp } from "../../src/app.ts";
import { env } from "../../src/config/env.ts";
import { getDb, schema } from "../../src/db/client.ts";
import { sha256 } from "../../src/lib/hash.ts";
import { authService } from "../../src/services/auth.ts";
import { SocialAuthService } from "../../src/services/social-auth.ts";
import {
  type SocialProfile,
  type SocialProvider,
  pkceChallenge,
  verifyProviderIdentity,
} from "../../src/services/social-providers.ts";

const db = getDb();
const verifier = "a".repeat(64);
const state = "b".repeat(64);
let subject = "google-one";
let email: string | null = "social@example.test";
let rejectProvider = false;
const service = new SocialAuthService(async (provider, code, providerVerifier, nonce) => {
  assert.equal(code, "provider-code");
  assert.equal(providerVerifier.length, 43);
  assert.equal(nonce.length, 43);
  if (rejectProvider) throw new Error("invalid signature");
  return { provider, subject, email, displayName: "Social learner" };
});
async function begin(provider: SocialProvider = "google", guestUserId?: string) {
  const started = await service.start(provider, pkceChallenge(verifier), state, guestUserId);
  const url = new URL(started.authorizationUrl);
  assert.equal(url.searchParams.get("code_challenge_method"), "S256");
  assert.equal(
    url.searchParams.get("redirect_uri"),
    `https://learning-app-api.rynni.cc/v1/auth/social/${provider}/callback`,
  );
  assert.ok(url.searchParams.get("nonce"));
  return url.searchParams.get("state")!;
}
async function complete(provider: SocialProvider = "google", guestUserId?: string) {
  const redirect = new URL(
    await service.callback(provider, {
      state: await begin(provider, guestUserId),
      code: "provider-code",
    }),
  );
  assert.equal(redirect.searchParams.get("state"), state);
  assert.equal(redirect.searchParams.has("accessToken"), false);
  return redirect.searchParams.get("code")!;
}
const fails = (action: Promise<unknown>, code = "SOCIAL_LOGIN_FAILED") =>
  assert.rejects(action, (error: any) => error.code === code);

// A forged/wrong PKCE verifier must not consume the valid code.
const first = await complete();
await fails(service.exchange(first, "x".repeat(64)));
const account = await service.exchange(first, verifier);
assert.equal(account.user.email, email);
assert.equal(account.user.isGuest, false);
assert.equal(
  (await authService.verifyAccessToken(account.tokens.accessToken)).sub,
  account.user.id,
);
await fails(service.exchange(first, verifier));

// Repeated provider login resolves by subject even after its email changes.
email = "changed@example.test";
assert.equal((await service.exchange(await complete(), verifier)).user.id, account.user.id);

// Atomic one-time redemption and callback replay protection.
const once = await complete();
const results = await Promise.allSettled([
  service.exchange(once, verifier),
  service.exchange(once, verifier),
]);
assert.equal(results.filter((r) => r.status === "fulfilled").length, 1);
const onceState = await begin();
await service.callback("google", { state: onceState, code: "provider-code" });
await fails(service.callback("google", { state: onceState, code: "provider-code" }));
const boundState = await begin();
await fails(service.callback("line", { state: boundState, code: "provider-code" }));
await service.callback("google", { state: boundState, code: "provider-code" });
await fails(service.callback("google", { state: "unknown", code: "provider-code" }));

const expiredState = await begin();
await db
  .update(schema.oauthStates)
  .set({ expiresAt: new Date(0) })
  .where(eq(schema.oauthStates.stateHash, sha256(expiredState)));
await fails(service.callback("google", { state: expiredState, code: "provider-code" }));
const expiredCode = await complete();
await db
  .update(schema.oauthCodes)
  .set({ expiresAt: new Date(0) })
  .where(eq(schema.oauthCodes.codeHash, sha256(expiredCode)));
await fails(service.exchange(expiredCode, verifier));

const cancelled = new URL(
  await service.callback("google", { state: await begin(), error: "access_denied" }),
);
assert.equal(cancelled.searchParams.get("error"), "cancelled");
rejectProvider = true;
const rejected = new URL(
  await service.callback("google", { state: await begin(), code: "provider-code" }),
);
assert.equal(rejected.searchParams.get("error"), "SOCIAL_LOGIN_FAILED");
assert.equal(rejected.searchParams.has("code"), false);
rejectProvider = false;

// Guest upgrade keeps the user ID, preferences, consent and owned study records.
const guest = await authService.createGuest();
subject = "line-one";
email = null;
const line = await service.exchange(await complete("line", guest.user.id), verifier);
assert.equal(line.user.id, guest.user.id);
assert.equal(line.user.isGuest, false);
assert.equal(line.user.email, null);
assert.deepEqual(line.user.preferences, guest.user.preferences);
assert.equal((await service.exchange(await complete("line"), verifier)).user.id, guest.user.id);
await db.delete(schema.users).where(eq(schema.users.id, guest.user.id));
assert.notEqual((await service.exchange(await complete("line"), verifier)).user.id, guest.user.id);

// Never auto-link a social identity to an existing email/password account.
const passwordUser = await authService.register({
  email: "existing@example.test",
  password: "password-for-test",
});
subject = "google-new";
email = "existing@example.test";
await fails(service.exchange(await complete(), verifier), "SOCIAL_EMAIL_CONFLICT");
assert.equal(
  (
    await db
      .select()
      .from(schema.socialIdentities)
      .where(
        and(
          eq(schema.socialIdentities.provider, "google"),
          eq(schema.socialIdentities.subject, subject),
        ),
      )
  ).length,
  0,
);
assert.equal((await authService.login(email, "password-for-test")).user.id, passwordUser.user.id);

// Exercise the real LINE verification boundary with controlled HTTP responses.
const originalFetch = globalThis.fetch;
let nonce = "verified-nonce";
let aud = env.LINE_CHANNEL_ID;
let exp = Math.floor(Date.now() / 1000) + 600;
globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
  if (String(input).endsWith("/token")) {
    assert.equal(new URLSearchParams(String(init?.body)).get("code_verifier"), verifier);
    return Response.json({ id_token: "provider-signed-token" });
  }
  assert.equal(String(input), "https://api.line.me/oauth2/v2.1/verify");
  return Response.json({
    iss: "https://access.line.me",
    aud,
    sub: "line-real",
    nonce,
    exp,
    name: "LINE learner",
  });
}) as typeof fetch;
const profile = await verifyProviderIdentity("line", "code", verifier, nonce);
assert.equal(profile.subject, "line-real");
assert.equal(profile.email, null);
nonce = "wrong";
await fails(verifyProviderIdentity("line", "code", verifier, "verified-nonce"));
nonce = "verified-nonce";
aud = "wrong-channel";
await fails(verifyProviderIdentity("line", "code", verifier, nonce));
aud = env.LINE_CHANNEL_ID;
exp = 0;
await fails(verifyProviderIdentity("line", "code", verifier, nonce));
globalThis.fetch = (async () =>
  new Response("upstream secret details", { status: 401 })) as unknown as typeof fetch;
await fails(verifyProviderIdentity("line", "code", verifier, nonce));
globalThis.fetch = originalFetch;

// Real RS256 verification against a simulated Google JWKS (no live credentials).
const keys = await generateKeyPair("RS256");
const publicKey = {
  ...(await exportJWK(keys.publicKey)),
  kid: "test-google-key",
  alg: "RS256",
  use: "sig",
};
let googleToken = "";
const signGoogle = (claims: Record<string, unknown> = {}, key = keys.privateKey) =>
  new SignJWT({
    nonce: "google-nonce",
    email: "verified@example.test",
    email_verified: true,
    ...claims,
  })
    .setProtectedHeader({ alg: "RS256", kid: "test-google-key" })
    .setIssuer("https://accounts.google.com")
    .setAudience(env.GOOGLE_CLIENT_ID!)
    .setSubject("google-signed-subject")
    .setIssuedAt()
    .setExpirationTime("5m")
    .sign(key);
globalThis.fetch = (async (input: string | URL | Request) => {
  if (String(input) === "https://oauth2.googleapis.com/token")
    return Response.json({ id_token: googleToken });
  assert.equal(String(input), "https://www.googleapis.com/oauth2/v3/certs");
  return Response.json({ keys: [publicKey] });
}) as typeof fetch;
googleToken = await signGoogle();
assert.equal(
  (await verifyProviderIdentity("google", "code", verifier, "google-nonce")).email,
  "verified@example.test",
);
googleToken = await signGoogle({ email_verified: false });
assert.equal(
  (await verifyProviderIdentity("google", "code", verifier, "google-nonce")).email,
  null,
);
googleToken = await signGoogle({ nonce: "wrong" });
await fails(verifyProviderIdentity("google", "code", verifier, "google-nonce"));
const forgedKeys = await generateKeyPair("RS256");
googleToken = await signGoogle({}, forgedKeys.privateKey);
await fails(verifyProviderIdentity("google", "code", verifier, "google-nonce"));
globalThis.fetch = originalFetch;

// Route contracts: server-owned callbacks, validation and safe missing-config behavior.
const app = createServerApp();
const call = (path: string, body?: unknown) =>
  app.handle(
    new Request(`http://localhost/v1/auth${path}`, {
      method: body ? "POST" : "GET",
      headers: { "content-type": "application/json" },
      ...(body ? { body: JSON.stringify(body) } : {}),
    }),
  );
assert.equal((await call("/social/providers")).headers.get("cache-control"), "no-store");
assert.equal((await call("/social/google/start", { codeChallenge: "bad", state })).status, 422);
assert.equal(
  (await call("/social/other/start", { codeChallenge: pkceChallenge(verifier), state })).status,
  422,
);
const startResponse = await call("/social/google/start", {
  codeChallenge: pkceChallenge(verifier),
  state,
  redirectUri: "https://attacker.test",
});
assert.equal(startResponse.status, 200);
assert.equal(
  new URL(((await startResponse.json()) as any).authorizationUrl).searchParams.get("redirect_uri"),
  "https://learning-app-api.rynni.cc/v1/auth/social/google/callback",
);
env.GOOGLE_CLIENT_SECRET = undefined;
assert.equal(
  (await call("/social/google/start", { codeChallenge: pkceChallenge(verifier), state })).status,
  503,
);
console.log("Social auth security and lifecycle scenarios passed");
