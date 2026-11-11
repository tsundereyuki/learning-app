import { eq } from "drizzle-orm";
import { getDb, schema } from "../db/client.ts";
import { AppError } from "../lib/errors.ts";
import { DEFAULT_DISPLAY_NAME, DEFAULT_USER_PREFERENCES } from "../lib/user-defaults.ts";
import { AuthTokenService } from "./auth-tokens.ts";
export type { AuthTokens, UserTokenPayload } from "./auth-tokens.ts";

export class AuthService extends AuthTokenService {
  public async createGuest(userAgent?: string) {
    const db = getDb();
    const [user] = await db
      .insert(schema.users)
      .values({
        isGuest: true,
        displayName: DEFAULT_DISPLAY_NAME,
        preferences: { ...DEFAULT_USER_PREFERENCES },
      })
      .returning();

    const tokens = await this.generateTokens(user.id, undefined, userAgent);
    return { user: formatUserResponse(user), tokens };
  }

  public async register(params: {
    email: string;
    password: string;
    displayName?: string;
    guestUserId?: string;
    userAgent?: string;
  }) {
    const db = getDb();
    const emailNorm = params.email.trim().toLowerCase();

    // Check if email already taken
    const [existing] = await db
      .select()
      .from(schema.users)
      .where(eq(schema.users.email, emailNorm));
    if (existing) {
      throw new AppError("EMAIL_TAKEN", { message: "Email is already registered" });
    }

    const passwordHash = await Bun.password.hash(params.password, { algorithm: "argon2id" });

    // Upgrade guest in place if valid guest user provided
    if (params.guestUserId) {
      const [guestUser] = await db
        .select()
        .from(schema.users)
        .where(eq(schema.users.id, params.guestUserId));

      if (guestUser?.isGuest) {
        const [upgraded] = await db
          .update(schema.users)
          .set({
            email: emailNorm,
            passwordHash,
            displayName: params.displayName?.trim() || guestUser.displayName,
            isGuest: false,
            updatedAt: new Date(),
          })
          .where(eq(schema.users.id, guestUser.id))
          .returning();

        const tokens = await this.generateTokens(upgraded.id, undefined, params.userAgent);
        return { user: formatUserResponse(upgraded), tokens };
      }
    }

    // New user registration
    const [newUser] = await db
      .insert(schema.users)
      .values({
        email: emailNorm,
        passwordHash,
        displayName: params.displayName?.trim() || DEFAULT_DISPLAY_NAME,
        isGuest: false,
        preferences: { ...DEFAULT_USER_PREFERENCES },
      })
      .returning();

    const tokens = await this.generateTokens(newUser.id, undefined, params.userAgent);
    return { user: formatUserResponse(newUser), tokens };
  }

  public async login(email: string, pass: string, userAgent?: string) {
    const db = getDb();
    const emailNorm = email.trim().toLowerCase();

    const [user] = await db.select().from(schema.users).where(eq(schema.users.email, emailNorm));
    if (!user || !user.passwordHash) {
      // Run dummy verify to mitigate timing attacks
      await Bun.password.verify(
        "dummy_password",
        "$argon2id$v=19$m=65536,t=2,p=1$fakehashfakehashfakehash$fakehash",
      );
      throw new AppError("INVALID_CREDENTIALS", { message: "Invalid email or password" });
    }

    const matches = await Bun.password.verify(pass, user.passwordHash);
    if (!matches) {
      throw new AppError("INVALID_CREDENTIALS", { message: "Invalid email or password" });
    }

    const tokens = await this.generateTokens(user.id, undefined, userAgent);
    return { user: formatUserResponse(user), tokens };
  }
}

export function formatUserResponse(user: typeof schema.users.$inferSelect) {
  return {
    id: user.id,
    email: user.email,
    displayName: user.displayName,
    isGuest: user.isGuest,
    preferences: user.preferences,
    consent: {
      aiProcessing: !!user.consentVersion,
      version: user.consentVersion,
      acceptedAt: user.consentAt ? user.consentAt.toISOString() : null,
    },
    createdAt: user.createdAt.toISOString(),
  };
}

export const authService = new AuthService();
