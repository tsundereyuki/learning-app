import { Elysia } from "elysia";
import { AppError } from "../lib/errors.ts";
import { formatUserResponse } from "../services/auth.ts";
import { clerkAuthService } from "../services/clerk-auth.ts";

/** Extracts the token from an `Authorization: Bearer <token>` header (scheme is case-insensitive). */
export function bearerToken(header: string | null): string | null {
  const match = header?.match(/^Bearer\s+(\S+)\s*$/i);
  return match ? match[1] : null;
}

/**
 * Resolves the signed-in user from a Clerk session token. `user` is the public profile shape,
 * `rawUser` the stored record for server-side checks.
 */
export const authPlugin = new Elysia({ name: "auth" }).derive(
  { as: "scoped" },
  async ({ request }) => {
    const token = bearerToken(request.headers.get("authorization"));
    if (!token) {
      throw new AppError("UNAUTHENTICATED", { message: "Missing or invalid Authorization header" });
    }

    const user = await clerkAuthService.authenticate(token);

    return {
      user: formatUserResponse(user),
      rawUser: user,
    };
  },
);
