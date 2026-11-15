import { and, eq, isNull } from "drizzle-orm";
import { getDb, schema } from "../db/client.ts";
import { AppError } from "../lib/errors.ts";
import { authService, formatUserResponse } from "./auth.ts";
import { verifyClerkIdentity } from "./clerk-gateway.ts";

type Identity = Awaited<ReturnType<typeof verifyClerkIdentity>>;

export class ClerkAuthService {
  private accountQueue: Promise<unknown> = Promise.resolve();

  constructor(private readonly verifyIdentity = verifyClerkIdentity) {}

  async exchange(token: string, authenticatedUserId?: string, userAgent?: string) {
    const identity = await this.verifyIdentity(token);
    const pending = this.accountQueue.then(() => this.resolveUser(identity, authenticatedUserId));
    this.accountQueue = pending.catch(() => {});
    const user = await pending;
    const tokens = await authService.generateTokens(
      user.id,
      undefined,
      userAgent,
      identity.sessionId,
    );
    return { user: formatUserResponse(user), tokens };
  }

  private async resolveUser(identity: Identity, authenticatedUserId?: string) {
    const db = getDb();
    const [linked] = await db
      .select()
      .from(schema.users)
      .where(eq(schema.users.clerkUserId, identity.id));
    if (linked) return linked;

    // externalId is set by the Backend API import, never by mobile profile fields.
    const importedId =
      identity.externalId && /^[0-9a-f-]{36}$/i.test(identity.externalId)
        ? identity.externalId
        : undefined;
    const localId = importedId ?? authenticatedUserId;
    const [local] = localId
      ? await db.select().from(schema.users).where(eq(schema.users.id, localId))
      : [];
    if (importedId && (!local || local.isGuest)) throw new AppError("SOCIAL_LOGIN_FAILED");
    if (local?.clerkUserId) throw new AppError("SOCIAL_EMAIL_CONFLICT");

    if (identity.email) {
      const [existingEmail] = await db
        .select()
        .from(schema.users)
        .where(eq(schema.users.email, identity.email));
      if (existingEmail && existingEmail.id !== local?.id)
        throw new AppError("SOCIAL_EMAIL_CONFLICT");
    }

    try {
      if (local) {
        const [updated] = await db
          .update(schema.users)
          .set({
            clerkUserId: identity.id,
            isGuest: false,
            // Registered accounts retain their profile. Guest data stays on the same UUID.
            ...(local.isGuest ? { email: identity.email, displayName: identity.displayName } : {}),
            updatedAt: new Date(),
          })
          .where(and(eq(schema.users.id, local.id), isNull(schema.users.clerkUserId)))
          .returning();
        if (!updated) throw new AppError("SOCIAL_EMAIL_CONFLICT");
        return updated;
      }
      const [created] = await db
        .insert(schema.users)
        .values({
          clerkUserId: identity.id,
          email: identity.email,
          displayName: identity.displayName,
          isGuest: false,
        })
        .returning();
      return created;
    } catch (error) {
      // Another API process may have created the same unique mapping first.
      const [winner] = await db
        .select()
        .from(schema.users)
        .where(eq(schema.users.clerkUserId, identity.id));
      if (winner) return winner;
      if (identity.email) {
        const [emailOwner] = await db
          .select()
          .from(schema.users)
          .where(eq(schema.users.email, identity.email));
        if (emailOwner) throw new AppError("SOCIAL_EMAIL_CONFLICT");
      }
      throw error;
    }
  }
}

export const clerkAuthService = new ClerkAuthService();
