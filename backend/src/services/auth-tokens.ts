import { randomBytes } from "node:crypto";
import { eq } from "drizzle-orm";
import { SignJWT, jwtVerify } from "jose";
import { env } from "../config/env.ts";
import { getDb, schema } from "../db/client.ts";
import { AppError } from "../lib/errors.ts";
import { sha256 } from "../lib/hash.ts";
import { generateId } from "../lib/ids.ts";
import { assertClerkSession } from "./clerk-gateway.ts";

export interface UserTokenPayload {
  sub: string;
  jti: string;
}

export interface AuthTokens {
  accessToken: string;
  accessTokenExpiresAt: string;
  refreshToken: string;
  refreshTokenExpiresAt: string;
}

export class AuthTokenService {
  private secretKey: Uint8Array;

  constructor() {
    this.secretKey = new TextEncoder().encode(env.JWT_SECRET);
  }

  public async generateTokens(
    userId: string,
    familyId?: string,
    userAgent?: string,
    clerkSessionId?: string,
  ): Promise<AuthTokens> {
    const db = getDb();
    const jti = generateId();
    const accessExp = Math.floor(Date.now() / 1000) + env.ACCESS_TOKEN_TTL_SEC;

    const accessToken = await new SignJWT({
      sub: userId,
      ...(clerkSessionId ? { clerkSessionId } : {}),
    })
      .setProtectedHeader({ alg: "HS256" })
      .setJti(jti)
      .setIssuedAt()
      .setExpirationTime(accessExp)
      .sign(this.secretKey);

    const refreshTokenRaw = randomBytes(48).toString("base64url");
    const refreshHash = sha256(refreshTokenRaw);
    const tokenFamily = familyId || generateId();
    const refreshExpDate = new Date(Date.now() + env.REFRESH_TOKEN_TTL_DAYS * 24 * 60 * 60 * 1000);

    await db.insert(schema.refreshTokens).values({
      userId,
      familyId: tokenFamily,
      tokenHash: refreshHash,
      expiresAt: refreshExpDate,
      userAgent: userAgent || null,
      clerkSessionId: clerkSessionId ?? null,
    });

    return {
      accessToken,
      accessTokenExpiresAt: new Date(accessExp * 1000).toISOString(),
      refreshToken: refreshTokenRaw,
      refreshTokenExpiresAt: refreshExpDate.toISOString(),
    };
  }

  public async verifyAccessToken(token: string): Promise<UserTokenPayload> {
    try {
      const { payload } = await jwtVerify(token, this.secretKey, {
        algorithms: ["HS256"],
      });

      if (!payload.sub || !payload.jti) {
        throw new AppError("UNAUTHENTICATED", { message: "Invalid token payload" });
      }

      if (typeof payload.clerkSessionId === "string")
        await assertClerkSession(payload.clerkSessionId);

      return {
        sub: payload.sub,
        jti: payload.jti,
      };
    } catch (err: any) {
      if (err instanceof AppError) throw err;
      if (err.code === "ERR_JWT_EXPIRED") {
        throw new AppError("TOKEN_EXPIRED", { message: "Access token has expired" });
      }
      throw new AppError("UNAUTHENTICATED", { message: "Invalid access token" });
    }
  }

  public async refresh(
    refreshTokenRaw: string,
    userAgent?: string,
  ): Promise<{ tokens: AuthTokens }> {
    const db = getDb();
    const tokenHash = sha256(refreshTokenRaw);

    const [record] = await db
      .select()
      .from(schema.refreshTokens)
      .where(eq(schema.refreshTokens.tokenHash, tokenHash));

    if (!record) {
      throw new AppError("REFRESH_TOKEN_INVALID", {
        message: "Refresh token not found or invalid",
      });
    }

    // Check reuse
    if (record.revokedAt) {
      // Token reuse detected! Revoke whole family
      await db
        .update(schema.refreshTokens)
        .set({ revokedAt: new Date() })
        .where(eq(schema.refreshTokens.familyId, record.familyId));

      throw new AppError("REFRESH_TOKEN_REUSED", {
        message: "Refresh token reuse detected; session family has been revoked",
      });
    }

    if (new Date() > record.expiresAt) {
      throw new AppError("REFRESH_TOKEN_INVALID", { message: "Refresh token has expired" });
    }

    if (record.clerkSessionId) await assertClerkSession(record.clerkSessionId);

    // Revoke old token and rotate
    await db
      .update(schema.refreshTokens)
      .set({ revokedAt: new Date() })
      .where(eq(schema.refreshTokens.id, record.id));

    const tokens = await this.generateTokens(
      record.userId,
      record.familyId,
      userAgent,
      record.clerkSessionId ?? undefined,
    );
    return { tokens };
  }

  public async logout(refreshTokenRaw: string): Promise<void> {
    const db = getDb();
    const tokenHash = sha256(refreshTokenRaw);
    await db
      .update(schema.refreshTokens)
      .set({ revokedAt: new Date() })
      .where(eq(schema.refreshTokens.tokenHash, tokenHash));
  }
}
