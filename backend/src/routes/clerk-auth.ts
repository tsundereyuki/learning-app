import { Elysia } from "elysia";
import { env } from "../config/env.ts";

export const clerkAuthRoutes = new Elysia({ prefix: "/v1/auth/clerk" }).get(
  "/config",
  ({ set }) => {
    set.headers["Cache-Control"] = "no-store";
    return { enabled: Boolean(env.CLERK_SECRET_KEY && env.CLERK_ISSUER) };
  },
  { detail: { tags: ["Auth"], summary: "Clerk backend availability" } },
);
