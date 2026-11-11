import { randomBytes } from "node:crypto";
import { and, eq, lt } from "drizzle-orm";
import { getDb, schema } from "../db/client.ts";
import { AppError } from "../lib/errors.ts";
import { sha256 } from "../lib/hash.ts";
import { authService, formatUserResponse } from "./auth.ts";
import {
  type SocialProfile,
  type SocialProvider,
  pkceChallenge,
  providerConfig,
  verifyProviderIdentity,
} from "./social-providers.ts";

const random = () => randomBytes(32).toString("base64url");
export const SOCIAL_RETURN_URL = "thaistudy://auth/callback";

export class SocialAuthService {
  private accountQueue: Promise<unknown> = Promise.resolve();
  constructor(private readonly verifyIdentity = verifyProviderIdentity) {}

  async start(
    provider: SocialProvider,
    appChallenge: string,
    appState: string,
    guestUserId?: string,
  ) {
    const config = providerConfig(provider);
    const db = getDb();
    await db.delete(schema.oauthStates).where(lt(schema.oauthStates.expiresAt, new Date()));
    await db.delete(schema.oauthCodes).where(lt(schema.oauthCodes.expiresAt, new Date()));
    const state = random();
    const nonce = random();
    const providerVerifier = random();
    await db.insert(schema.oauthStates).values({
      stateHash: sha256(state),
      provider,
      nonce,
      providerVerifier,
      appChallenge,
      appState,
      guestUserId: guestUserId ?? null,
      expiresAt: new Date(Date.now() + 10 * 60_000),
    });
    const url = new URL(config.authorizeUrl);
    url.search = new URLSearchParams({
      response_type: "code",
      client_id: config.clientId,
      redirect_uri: config.callback,
      scope: provider === "google" ? "openid profile email" : "openid profile",
      state,
      nonce,
      code_challenge: pkceChallenge(providerVerifier),
      code_challenge_method: "S256",
      ...(provider === "google" ? { prompt: "select_account" } : {}),
    }).toString();
    return { authorizationUrl: url.toString() };
  }

  async callback(
    provider: SocialProvider,
    query: { state?: string; code?: string; error?: string },
  ) {
    const db = getDb();
    if (!query.state) throw new AppError("SOCIAL_LOGIN_FAILED");
    // Atomic consume: state cannot authorize a second callback, even concurrently.
    const [flow] = await db
      .delete(schema.oauthStates)
      .where(
        and(
          eq(schema.oauthStates.stateHash, sha256(query.state)),
          eq(schema.oauthStates.provider, provider),
        ),
      )
      .returning();
    if (!flow || flow.expiresAt <= new Date()) throw new AppError("SOCIAL_LOGIN_FAILED");
    const target = new URL(SOCIAL_RETURN_URL);
    target.searchParams.set("state", flow.appState);
    if (query.error || !query.code) {
      target.searchParams.set(
        "error",
        query.error === "access_denied" ? "cancelled" : "SOCIAL_LOGIN_FAILED",
      );
      return target.toString();
    }
    try {
      const profile = await this.verifyIdentity(
        provider,
        query.code,
        flow.providerVerifier,
        flow.nonce,
      );
      const code = random();
      await db.insert(schema.oauthCodes).values({
        codeHash: sha256(code),
        profile,
        appChallenge: flow.appChallenge,
        guestUserId: flow.guestUserId ?? null,
        expiresAt: new Date(Date.now() + 60_000),
      });
      target.searchParams.set("code", code);
    } catch {
      target.searchParams.set("error", "SOCIAL_LOGIN_FAILED");
    }
    return target.toString();
  }

  async exchange(code: string, verifier: string, userAgent?: string) {
    const db = getDb();
    const condition = and(
      eq(schema.oauthCodes.codeHash, sha256(code)),
      eq(schema.oauthCodes.appChallenge, pkceChallenge(verifier)),
    );
    const [flow] = await db.delete(schema.oauthCodes).where(condition).returning();
    if (!flow || flow.expiresAt <= new Date()) throw new AppError("SOCIAL_LOGIN_FAILED");
    // Serialize account creation for the single-process JSON adapter as well as SQL uniqueness.
    const pending = this.accountQueue.then(() =>
      this.resolveUser(flow.profile as SocialProfile, flow.guestUserId),
    );
    this.accountQueue = pending.catch(() => {});
    const user = await pending;
    const tokens = await authService.generateTokens(user.id, undefined, userAgent);
    return { user: formatUserResponse(user), tokens };
  }

  private async resolveUser(profile: SocialProfile, guestUserId?: string) {
    return getDb().transaction(async (db) => {
      const [identity] = await db
        .select()
        .from(schema.socialIdentities)
        .where(
          and(
            eq(schema.socialIdentities.provider, profile.provider),
            eq(schema.socialIdentities.subject, profile.subject),
          ),
        );
      if (identity) {
        const [user] = await db
          .select()
          .from(schema.users)
          .where(eq(schema.users.id, identity.userId));
        if (user) return user;
        // PostgreSQL cascades account deletion; the JSON adapter has no FK engine.
        await db
          .delete(schema.socialIdentities)
          .where(
            and(
              eq(schema.socialIdentities.provider, profile.provider),
              eq(schema.socialIdentities.subject, profile.subject),
            ),
          );
      }
      if (profile.email) {
        const [existing] = await db
          .select()
          .from(schema.users)
          .where(eq(schema.users.email, profile.email));
        if (existing) throw new AppError("SOCIAL_EMAIL_CONFLICT");
      }
      const [guest] = guestUserId
        ? await db.select().from(schema.users).where(eq(schema.users.id, guestUserId))
        : [];
      const [user] = guest?.isGuest
        ? await db
            .update(schema.users)
            .set({
              email: profile.email,
              displayName: profile.displayName,
              isGuest: false,
              updatedAt: new Date(),
            })
            .where(and(eq(schema.users.id, guest.id), eq(schema.users.isGuest, true)))
            .returning()
        : await db
            .insert(schema.users)
            .values({ email: profile.email, displayName: profile.displayName, isGuest: false })
            .returning();
      if (!user) throw new AppError("SOCIAL_LOGIN_FAILED");
      await db
        .insert(schema.socialIdentities)
        .values({ provider: profile.provider, subject: profile.subject, userId: user.id });
      return user;
    });
  }
}

export const socialAuthService = new SocialAuthService();
