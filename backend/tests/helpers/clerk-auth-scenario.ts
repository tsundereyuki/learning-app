import { expect, mock } from "bun:test";

let active = true;
let banned = false;
let locked = false;
let deleted = false;
let failDeletion = false;
let sessionOwner: string | null = null;
let identity = {
  id: "user_clerk1",
  externalId: null as string | null,
  email: "clerk@example.test" as string | null,
};
mock.module("@clerk/backend", () => ({
  verifyToken: async (token: string, options: { issuer?: string }) => {
    expect(options.issuer).toBe("https://clerk.test");
    if (token !== "verified-token" || deleted) throw new Error("invalid signature");
    return { sub: identity.id, sid: "sess_test" };
  },
  createClerkClient: () => ({
    sessions: {
      getSession: async () => ({
        id: "sess_test",
        userId: sessionOwner ?? identity.id,
        status: active ? "active" : "revoked",
        expireAt: Date.now() + 60000,
      }),
    },
    users: {
      getUser: async () => ({
        id: identity.id,
        externalId: identity.externalId,
        fullName: "Clerk Learner",
        banned,
        locked,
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
      deleteUser: async (id: string) => {
        expect(id).toBe(identity.id);
        if (failDeletion) throw new Error("Clerk unavailable");
        deleted = true;
      },
    },
  }),
}));
const { clerkAuthService } = await import("../../src/services/clerk-auth.ts");
const { createServerApp } = await import("../../src/app.ts");
const { getDb, schema } = await import("../../src/db/client.ts");
const { eq } = await import("drizzle-orm");
const db = getDb();
const app = createServerApp();
const call = (path: string, token = "verified-token", method = "GET", body?: unknown) =>
  app.handle(
    new Request(`http://localhost/v1${path}`, {
      method,
      headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    }),
  );
const user = await clerkAuthService.authenticate("verified-token");
expect(user.clerkUserId).toBe(identity.id);
expect(
  (
    await Promise.all(
      Array.from({ length: 4 }, () => clerkAuthService.authenticate("verified-token")),
    )
  ).every((result) => result.id === user.id),
).toBe(true);
expect((await call("/me")).status).toBe(200);
expect(await db.select().from(schema.refreshTokens)).toHaveLength(0);
for (const path of [
  "guest",
  "register",
  "login",
  "refresh",
  "logout",
  "social/google/start",
  "social/exchange",
  "clerk/exchange",
]) {
  expect((await call(`/auth/${path}`, "old-app-token", "POST", {})).status).toBe(404);
}
expect((await call("/me", "old-app-token")).status).toBe(401);
active = false;
expect((await call("/me")).status).toBe(401);
active = true;
sessionOwner = "another-user";
expect((await call("/me")).status).toBe(401);
sessionOwner = null;
banned = true;
expect((await call("/me")).status).toBe(401);
banned = false;
locked = true;
expect((await call("/me")).status).toBe(401);
locked = false;
identity = { id: "user_conflict", externalId: null, email: "clerk@example.test" };
await expect(clerkAuthService.authenticate("verified-token")).rejects.toMatchObject({
  code: "SOCIAL_EMAIL_CONFLICT",
});
identity = { id: "user_line", externalId: null, email: null };
const line = await clerkAuthService.authenticate("verified-token");
expect(line.email).toBeNull();
const [guest] = await db
  .insert(schema.users)
  .values({ isGuest: true, consentVersion: "guest-consent", consentAt: new Date() })
  .returning();
identity = { id: "user_migrated_guest", externalId: guest.id, email: null };
const upgraded = await clerkAuthService.authenticate("verified-token");
expect(upgraded.id).toBe(guest.id);
expect(upgraded.isGuest).toBe(false);
expect(upgraded.consentVersion).toBe("guest-consent");
const [legacy] = await db
  .insert(schema.users)
  .values({
    email: "legacy@example.test",
    clerkUserId: null,
    displayName: "Legacy",
    consentVersion: "test-consent",
    consentAt: new Date(),
  })
  .returning();
identity = { id: "user_imported", externalId: legacy.id, email: "legacy@example.test" };
const imported = await clerkAuthService.authenticate("verified-token");
expect(imported.id).toBe(legacy.id);
expect(imported.consentVersion).toBe("test-consent");
identity = {
  id: "user_invalid_import",
  externalId: "00000000-0000-0000-0000-000000000000",
  email: null,
};
await expect(clerkAuthService.authenticate("verified-token")).rejects.toMatchObject({
  code: "SOCIAL_LOGIN_FAILED",
});
identity = { id: "user_imported", externalId: legacy.id, email: "legacy@example.test" };
expect((await call("/me", "verified-token", "DELETE", { confirm: "WRONG" })).status).toBe(422);
expect(deleted).toBe(false);
const savedSources: { id: string; owner: string }[] = [];
for (const owner of [legacy.id, legacy.id, user.id]) {
  const [source] = await db
    .insert(schema.sources)
    .values({
      userId: owner,
      title: "Private",
      kind: "images",
      originalFilenames: ["page.jpg"],
      sizeBytes: 10,
      pageCount: 1,
      fileCount: 1,
      contentHash: `hash-${savedSources.length}`,
    })
    .returning();
  savedSources.push({ id: source.id, owner });
  await db
    .insert(schema.sourceFiles)
    .values({ sourceId: source.id, idx: 0, storageKey: "test", mime: "image/jpeg", sizeBytes: 10 });
  await db
    .insert(schema.sourceChunks)
    .values({ sourceId: source.id, idx: 0, text: "Private notes", charCount: 13 });
}
expect((await call(`/sources/${savedSources[2].id}`)).status).toBe(404);
const [material] = await db
  .insert(schema.materials)
  .values({ userId: legacy.id, type: "quiz", title: "Quiz", content: {}, generatedBy: {} })
  .returning();
const [study] = await db
  .insert(schema.studySessions)
  .values({ userId: legacy.id, materialId: material.id, mode: "quiz", itemsTotal: 1 })
  .returning();
await db.insert(schema.studyAnswers).values({ sessionId: study.id, itemId: "one" });
failDeletion = true;
expect((await call("/me", "verified-token", "DELETE", { confirm: "DELETE" })).status).toBe(500);
expect((await db.select().from(schema.users).where(eq(schema.users.id, legacy.id))).length).toBe(1);
failDeletion = false;
expect((await call("/me", "verified-token", "DELETE", { confirm: "DELETE" })).status).toBe(204);
expect(deleted).toBe(true);
expect(await db.select().from(schema.studyAnswers)).toHaveLength(0);
expect(await db.select().from(schema.studySessions)).toHaveLength(0);
expect(await db.select().from(schema.materials)).toHaveLength(0);
expect(await db.select().from(schema.sources)).toHaveLength(1);
expect(await db.select().from(schema.sourceFiles)).toHaveLength(1);
expect(await db.select().from(schema.sourceChunks)).toHaveLength(1);
expect((await db.select().from(schema.sourceFiles))[0].sourceId).toBe(savedSources[2].id);

expect((await db.select().from(schema.users).where(eq(schema.users.id, legacy.id))).length).toBe(0);
expect((await call("/me")).status).toBe(401);
expect((await db.select().from(schema.users).where(eq(schema.users.id, user.id))).length).toBe(1);
console.log(
  "Clerk-only routes, account mappings, imports, conflicts, revocation and identity deletion verified.",
);
