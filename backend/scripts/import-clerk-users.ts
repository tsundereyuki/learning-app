import { and, eq, isNull } from "drizzle-orm";
import { getDb, schema } from "../src/db/client.ts";
import { clerkClient } from "../src/services/clerk-gateway.ts";

// Dry run by default. Never log email addresses, password digests, or API keys.
const apply = process.argv.includes("--apply");
const db = getDb();
const users = (await db.select().from(schema.users)).filter(
  (user) => !user.isGuest && user.email && user.passwordHash,
);
const client = clerkClient();
async function bindUser(userId: string, clerkUserId: string) {
  const [updated] = await db
    .update(schema.users)
    .set({ clerkUserId })
    .where(and(eq(schema.users.id, userId), isNull(schema.users.clerkUserId)))
    .returning();
  if (updated) return;
  const [current] = await db.select().from(schema.users).where(eq(schema.users.id, userId));
  if (current?.clerkUserId !== clerkUserId)
    throw new Error(`Conflicting mapping for user ${userId}`);
}
let imported = 0;
let skipped = 0;
for (const user of users) {
  if (!user.email || !user.passwordHash) continue;
  if (!user.passwordHash.startsWith("$argon2id$"))
    throw new Error(`Unsupported password digest for user ${user.id}`);
  const matches = await client.users.getUserList({ externalId: [user.id] });
  const existing = matches.data[0];
  if (existing) {
    if (user.clerkUserId && user.clerkUserId !== existing.id)
      throw new Error(`Conflicting mapping for user ${user.id}`);
    if (apply) await bindUser(user.id, existing.id);
    skipped++;
    continue;
  }
  if (user.clerkUserId) throw new Error(`User ${user.id} already has a different Clerk mapping`);
  const emailMatches = await client.users.getUserList({ emailAddress: [user.email] });
  if (emailMatches.data.length > 0) {
    throw new Error(
      `Clerk email conflict for user ${user.id}. Link the account explicitly before importing.`,
    );
  }
  if (apply) {
    const created = await client.users.createUser({
      externalId: user.id,
      emailAddress: [user.email],
      emailAddressIdentificationStatus: ["reserved"],
      passwordDigest: user.passwordHash,
      passwordHasher: "argon2id",
    });
    await bindUser(user.id, created.id);
  }
  imported++;
}
console.log(
  JSON.stringify({
    mode: apply ? "apply" : "dry-run",
    eligible: users.length,
    importedOrPlanned: imported,
    alreadyImported: skipped,
  }),
);
