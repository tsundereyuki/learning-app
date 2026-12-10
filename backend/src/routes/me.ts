import { eq } from "drizzle-orm";
import { Elysia, t } from "elysia";
import { env } from "../config/env.ts";
import { getDb, schema } from "../db/client.ts";
import { AppError } from "../lib/errors.ts";
import { authPlugin } from "../plugins/auth.ts";
import { formatUserResponse } from "../services/auth.ts";
import { clerkClient } from "../services/clerk-gateway.ts";
import { storage } from "../storage/local.ts";
import { levelSchema } from "./schemas.ts";

export const meRoutes = new Elysia({ prefix: "/v1/me" })
  .use(authPlugin)
  .get("", ({ user }) => user, {
    detail: {
      tags: ["User"],
      summary: "Get current user profile",
    },
  })
  .patch(
    "",
    async ({ user, body }) => {
      const currentPrefs = (user.preferences as Record<string, unknown> | null) ?? {};
      const newPrefs = body.preferences ? { ...currentPrefs, ...body.preferences } : currentPrefs;

      const [updated] = await getDb()
        .update(schema.users)
        .set({
          displayName: body.displayName?.trim() || user.displayName,
          preferences: newPrefs,
          updatedAt: new Date(),
        })
        .where(eq(schema.users.id, user.id))
        .returning();

      return formatUserResponse(updated);
    },
    {
      body: t.Object({
        displayName: t.Optional(t.String({ maxLength: 60 })),
        preferences: t.Optional(
          t.Object({
            uiLanguage: t.Optional(t.Union([t.Literal("th"), t.Literal("en")])),
            contentLanguage: t.Optional(
              t.Union([t.Literal("auto"), t.Literal("th"), t.Literal("en")]),
            ),
            level: t.Optional(levelSchema),
            theme: t.Optional(
              t.Union([t.Literal("system"), t.Literal("light"), t.Literal("dark")]),
            ),
          }),
        ),
      }),
      detail: {
        tags: ["User"],
        summary: "Update profile and preferences",
      },
    },
  )
  .put(
    "/consent",
    async ({ user, body }) => {
      // Consent is only valid for the terms the client actually showed: the current version.
      if (body.version !== env.CONSENT_VERSION) {
        throw new AppError("VALIDATION_ERROR", {
          message: "Consent version is outdated; reload the current terms",
          details: {
            fields: [{ path: "/version", message: "Must match the current consent version" }],
            currentVersion: env.CONSENT_VERSION,
          },
        });
      }
      const [updated] = await getDb()
        .update(schema.users)
        .set({
          consentVersion: body.version,
          consentAt: new Date(),
          updatedAt: new Date(),
        })
        .where(eq(schema.users.id, user.id))
        .returning();

      return formatUserResponse(updated);
    },
    {
      body: t.Object({
        aiProcessing: t.Literal(true),
        version: t.String({ minLength: 1, maxLength: 64 }),
      }),
      detail: {
        tags: ["User"],
        summary: "Record user consent for AI processing",
        description: "`version` must equal `consentVersion` from GET /v1/meta.",
      },
    },
  )
  .delete(
    "",
    async ({ user, rawUser, set }) => {
      if (!rawUser.clerkUserId) throw new AppError("UNAUTHENTICATED");

      const db = getDb();
      // Delete data before the identity, so failed cleanup can be retried while signed in.
      await storage.deletePrefix(`users/${user.id}`);
      // Child rows (files, chunks, messages, answers, progress) cascade with their parents.
      for (const table of [
        schema.jobs,
        schema.conversations,
        schema.studySessions,
        schema.materials,
        schema.sources,
        schema.idempotencyKeys,
        schema.usageCounters,
        schema.refreshTokens,
        schema.socialIdentities,
      ]) {
        await db.delete(table).where(eq(table.userId, user.id));
      }
      await db.delete(schema.oauthStates).where(eq(schema.oauthStates.guestUserId, user.id));
      await db.delete(schema.oauthCodes).where(eq(schema.oauthCodes.guestUserId, user.id));
      // Cross-service deletion is not atomic; a failure here leaves an empty local account
      // that the user can delete again.
      await clerkClient().users.deleteUser(rawUser.clerkUserId);
      await db.delete(schema.users).where(eq(schema.users.id, user.id));

      set.status = 204;
      return null;
    },
    {
      body: t.Object({
        confirm: t.Literal("DELETE"),
      }),
      detail: {
        tags: ["User"],
        summary: "Hard delete user account and all data",
        description: 'Requires the JSON body `{ "confirm": "DELETE" }`. Returns 204.',
      },
    },
  );
