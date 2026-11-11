import { eq } from "drizzle-orm";
import { Elysia, t } from "elysia";
import { env } from "../config/env.ts";
import { getDb, schema } from "../db/client.ts";
import { authService } from "../services/auth.ts";
import { socialAuthService } from "../services/social-auth.ts";

const socialProvider = t.Union([t.Literal("google"), t.Literal("line")]);

export const socialAuthRoutes = new Elysia({ prefix: "/v1/auth" })
  .get(
    "/social/providers",
    ({ set }) => {
      set.headers["Cache-Control"] = "no-store";
      return {
        google: Boolean(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET),
        line: Boolean(env.LINE_CHANNEL_ID && env.LINE_CHANNEL_SECRET),
      };
    },
    { detail: { tags: ["Auth"], summary: "Available social sign-in providers" } },
  )
  .post(
    "/social/:provider/start",
    async ({ params, body, request, set }) => {
      set.headers["Cache-Control"] = "no-store";
      let guestUserId: string | undefined;
      const header = request.headers.get("authorization");
      if (header?.startsWith("Bearer ")) {
        const payload = await authService.verifyAccessToken(header.slice(7).trim());
        const [user] = await getDb()
          .select()
          .from(schema.users)
          .where(eq(schema.users.id, payload.sub));
        if (user?.isGuest) guestUserId = user.id;
      }
      return socialAuthService.start(params.provider, body.codeChallenge, body.state, guestUserId);
    },
    {
      params: t.Object({ provider: socialProvider }),
      body: t.Object({
        codeChallenge: t.String({ pattern: "^[A-Za-z0-9_-]{43}$" }),
        state: t.String({ pattern: "^[A-Za-z0-9_-]{32,128}$" }),
      }),
      detail: { tags: ["Auth"], summary: "Begin PKCE-protected social sign-in" },
    },
  )
  .get(
    "/social/:provider/callback",
    async ({ params, query }) => {
      const location = await socialAuthService.callback(params.provider, query);
      return new Response(null, {
        status: 302,
        headers: {
          Location: location,
          "Cache-Control": "no-store",
          "Referrer-Policy": "no-referrer",
        },
      });
    },
    {
      params: t.Object({ provider: socialProvider }),
      query: t.Object(
        {
          state: t.Optional(t.String({ maxLength: 128 })),
          code: t.Optional(t.String({ maxLength: 4096 })),
          error: t.Optional(t.String({ maxLength: 256 })),
        },
        { additionalProperties: true },
      ),
      detail: {
        tags: ["Auth"],
        summary: "OAuth provider callback (register this HTTPS URL with the provider)",
      },
    },
  )
  .post(
    "/social/exchange",
    async ({ body, request, set }) => {
      set.headers["Cache-Control"] = "no-store";
      return socialAuthService.exchange(
        body.code,
        body.codeVerifier,
        request.headers.get("user-agent") || undefined,
      );
    },
    {
      body: t.Object({
        code: t.String({ pattern: "^[A-Za-z0-9_-]{43}$" }),
        codeVerifier: t.String({ pattern: "^[A-Za-z0-9._~-]{43,128}$" }),
      }),
      detail: { tags: ["Auth"], summary: "Redeem a single-use social sign-in code" },
    },
  );
