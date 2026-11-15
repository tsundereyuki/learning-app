import { Elysia, t } from "elysia";
import { env } from "../config/env.ts";
import { authService } from "../services/auth.ts";
import { clerkAuthService } from "../services/clerk-auth.ts";

export const clerkAuthRoutes = new Elysia({ prefix: "/v1/auth/clerk" })
  .get(
    "/config",
    ({ set }) => {
      set.headers["Cache-Control"] = "no-store";
      return { enabled: Boolean(env.CLERK_SECRET_KEY && env.CLERK_ISSUER) };
    },
    { detail: { tags: ["Auth"], summary: "Clerk backend availability" } },
  )
  .post(
    "/exchange",
    async ({ body, request, set }) => {
      set.headers["Cache-Control"] = "no-store";
      const header = request.headers.get("authorization");
      const localUserId = header?.startsWith("Bearer ")
        ? (await authService.verifyAccessToken(header.slice(7))).sub
        : undefined;
      return clerkAuthService.exchange(
        body.token,
        localUserId,
        request.headers.get("user-agent") ?? undefined,
      );
    },
    {
      body: t.Object({ token: t.String({ minLength: 1, maxLength: 16384 }) }),
      detail: { tags: ["Auth"], summary: "Exchange verified Clerk session for application tokens" },
    },
  );
