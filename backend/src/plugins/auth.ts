import { Elysia } from "elysia";
import { AppError } from "../lib/errors.ts";
import { formatUserResponse } from "../services/auth.ts";
import { clerkAuthService } from "../services/clerk-auth.ts";

export const authPlugin = new Elysia({ name: "auth" }).derive(
  { as: "scoped" },
  async ({ request }) => {
    const authHeader = request.headers.get("authorization");
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      throw new AppError("UNAUTHENTICATED", { message: "Missing or invalid Authorization header" });
    }

    const token = authHeader.substring(7).trim();
    const user = await clerkAuthService.authenticate(token);

    return {
      user: formatUserResponse(user),
      rawUser: user,
    };
  },
);
