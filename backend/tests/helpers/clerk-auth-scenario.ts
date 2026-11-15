import { expect, mock } from "bun:test";

let active = true;
let identity = {
  id: "user_clerk1",
  externalId: null as string | null,
  email: "clerk@example.test" as string | null,
};
mock.module("@clerk/backend", () => ({
  verifyToken: async (token: string, options: { issuer?: string }) => {
    expect(options.issuer).toBe("https://clerk.test");
    if (token !== "verified-token") throw new Error("invalid signature");
    return { sub: identity.id, sid: "sess_test" };
  },
  createClerkClient: () => ({
    sessions: {
      getSession: async () => ({
        id: "sess_test",
        userId: identity.id,
        status: active ? "active" : "revoked",
        expireAt: Date.now() + 60000,
      }),
    },
    users: {
      getUser: async () => ({
        id: identity.id,
        externalId: identity.externalId,
        fullName: "Clerk Learner",
        banned: false,
        locked: false,
        primaryEmailAddressId: identity.email ? "email_test" : null,
        emailAddresses: identity.email
          ? [
              {
                id: "email_test",
                emailAddress: identity.email,
                verification: { status: "verified" },
              },
            ]
          : [],
      }),
    },
  }),
}));

const { authService } = await import("../../src/services/auth.ts");
const { clerkAuthService } = await import("../../src/services/clerk-auth.ts");
const { getDb, schema } = await import("../../src/db/client.ts");
const { eq } = await import("drizzle-orm");
const db = getDb();
const guest = await authService.createGuest();
await db
  .update(schema.users)
  .set({ consentVersion: "test-consent", consentAt: new Date() })
  .where(eq(schema.users.id, guest.user.id));
const upgraded = await clerkAuthService.exchange("verified-token", guest.user.id);
expect(upgraded.user.id).toBe(guest.user.id);
expect(upgraded.user.isGuest).toBe(false);
expect(upgraded.user.consent.aiProcessing).toBe(true);
expect((await authService.verifyAccessToken(upgraded.tokens.accessToken)).sub).toBe(guest.user.id);
expect(
  (
    await Promise.all(Array.from({ length: 4 }, () => clerkAuthService.exchange("verified-token")))
  ).every((result) => result.user.id === guest.user.id),
).toBe(true);
await expect(clerkAuthService.exchange("invalid-token")).rejects.toMatchObject({
  code: "SOCIAL_LOGIN_FAILED",
});
active = false;
await expect(authService.verifyAccessToken(upgraded.tokens.accessToken)).rejects.toMatchObject({
  code: "UNAUTHENTICATED",
});
await expect(authService.refresh(upgraded.tokens.refreshToken)).rejects.toMatchObject({
  code: "UNAUTHENTICATED",
});
active = true;
identity = { id: "user_conflict", externalId: null, email: "clerk@example.test" };
await expect(clerkAuthService.exchange("verified-token")).rejects.toMatchObject({
  code: "SOCIAL_EMAIL_CONFLICT",
});
identity = { id: "user_line", externalId: null, email: null };
const line = await clerkAuthService.exchange("verified-token");
expect(line.user.email).toBeNull();
const legacy = await authService.register({
  email: "legacy@example.test",
  password: "long-password-123",
});
identity = { id: "user_imported", externalId: legacy.user.id, email: "legacy@example.test" };
expect((await clerkAuthService.exchange("verified-token")).user.id).toBe(legacy.user.id);
identity = { id: "user_other", externalId: null, email: null };
await expect(clerkAuthService.exchange("verified-token", legacy.user.id)).rejects.toMatchObject({
  code: "SOCIAL_EMAIL_CONFLICT",
});
console.log(
  "Clerk mapping, guest data, imports, conflicts, invalid proofs, and revoked sessions verified.",
);
