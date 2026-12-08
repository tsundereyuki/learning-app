import { createClerkClient, verifyToken } from "@clerk/backend";
import { env } from "../config/env.ts";
import { AppError } from "../lib/errors.ts";
import { DEFAULT_DISPLAY_NAME } from "../lib/user-defaults.ts";

export function clerkClient() {
  if (!env.CLERK_SECRET_KEY || !env.CLERK_ISSUER) {
    throw new AppError("SOCIAL_LOGIN_NOT_CONFIGURED");
  }
  return createClerkClient({ secretKey: env.CLERK_SECRET_KEY });
}

export async function assertClerkSession(sessionId: string) {
  try {
    const session = await clerkClient().sessions.getSession(sessionId);
    if (session.status !== "active" || session.expireAt <= Date.now()) {
      throw new AppError("UNAUTHENTICATED");
    }
    return session;
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw new AppError("UNAUTHENTICATED");
  }
}

export async function verifyClerkIdentity(token: string) {
  const client = clerkClient();
  try {
    const payload = await verifyToken(token, {
      secretKey: env.CLERK_SECRET_KEY,
      issuer: env.CLERK_ISSUER,
      authorizedParties: env.CLERK_AUTHORIZED_PARTIES.split(",")
        .map((value) => value.trim())
        .filter(Boolean),
    });
    if (!payload.sub || !payload.sid) throw new AppError("UNAUTHENTICATED");
    const session = await assertClerkSession(payload.sid);
    if (session.userId !== payload.sub) throw new AppError("UNAUTHENTICATED");
    const user = await client.users.getUser(payload.sub);
    if (user.banned || user.locked) throw new AppError("UNAUTHENTICATED");
    const email = user.emailAddresses.find(
      (address) =>
        address.id === user.primaryEmailAddressId && address.verification?.status === "verified",
    );
    return {
      id: user.id,
      sessionId: session.id,
      externalId: user.externalId,
      email: email?.emailAddress.trim().toLowerCase() ?? null,
      displayName: user.fullName?.trim().slice(0, 60) || DEFAULT_DISPLAY_NAME,
    };
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw new AppError("UNAUTHENTICATED");
  }
}
