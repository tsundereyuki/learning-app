import { Elysia, t } from "elysia";
import type { schema } from "../db/client.ts";
import { AppError } from "../lib/errors.ts";
import { authPlugin } from "../plugins/auth.ts";
import { conversationService } from "../services/conversations.ts";
import { idempotencyService } from "../services/idempotency.ts";
import {
  contentLanguageSchema,
  idParams,
  levelOrAutoSchema,
  paginationQuery,
  requireIdempotencyKey,
} from "./schemas.ts";

/** Matches the `maxChatMessageChars` limit published by GET /v1/meta. */
export const MAX_CHAT_MESSAGE_CHARS = 4000;

// Single-conversation responses omit the preview that list items carry.
function serializeConversation(conv: typeof schema.conversations.$inferSelect) {
  return {
    id: conv.id,
    title: conv.title,
    sourceId: conv.sourceId,
    lastMessagePreview: null,
    createdAt: conv.createdAt.toISOString(),
    updatedAt: conv.updatedAt.toISOString(),
  };
}

export const conversationRoutes = new Elysia({ prefix: "/v1/conversations" })
  .use(authPlugin)
  .post(
    "",
    async ({ user, body, set }) => {
      const conv = await conversationService.createConversation(
        user.id,
        body.title,
        body.sourceId || null,
      );
      set.status = 201;
      set.headers.Location = `/v1/conversations/${conv.id}`;
      return serializeConversation(conv);
    },
    {
      body: t.Object({
        title: t.Optional(t.String({ maxLength: 120 })),
        sourceId: t.Optional(t.Union([t.String({ maxLength: 64 }), t.Null()])),
      }),
      detail: { tags: ["Chat"], summary: "Create a new conversation" },
    },
  )
  .get(
    "",
    async ({ user, query }) =>
      conversationService.listConversations({
        userId: user.id,
        sourceId: query.sourceId,
        limit: query.limit,
        cursor: query.cursor,
      }),
    {
      query: t.Object({
        sourceId: t.Optional(t.String({ minLength: 1, maxLength: 64 })),
        ...paginationQuery,
      }),
      detail: { tags: ["Chat"], summary: "List user conversations (recently updated first)" },
    },
  )
  .get(
    "/:id",
    async ({ user, params }) =>
      serializeConversation(await conversationService.getConversation(user.id, params.id)),
    {
      params: idParams,
      detail: { tags: ["Chat"], summary: "Get conversation details by ID" },
    },
  )
  .patch(
    "/:id",
    async ({ user, params, body }) => {
      const title = body.title.trim();
      if (!title) {
        throw new AppError("VALIDATION_ERROR", {
          message: "Title cannot be blank",
          details: { fields: [{ path: "/title", message: "Cannot be blank" }] },
        });
      }
      return serializeConversation(
        await conversationService.updateConversation(user.id, params.id, title),
      );
    },
    {
      params: idParams,
      body: t.Object({ title: t.String({ minLength: 1, maxLength: 120 }) }),
      detail: { tags: ["Chat"], summary: "Update conversation title" },
    },
  )
  .delete(
    "/:id",
    async ({ user, params, set }) => {
      await conversationService.deleteConversation(user.id, params.id);
      set.status = 204;
      return null;
    },
    {
      params: idParams,
      detail: { tags: ["Chat"], summary: "Delete conversation and messages" },
    },
  )
  .get(
    "/:id/messages",
    async ({ user, params, query }) =>
      conversationService.listMessages({
        userId: user.id,
        conversationId: params.id,
        limit: query.limit,
        cursor: query.cursor,
      }),
    {
      params: idParams,
      query: t.Object(paginationQuery),
      detail: { tags: ["Chat"], summary: "List messages in conversation (newest first)" },
    },
  )
  .post(
    "/:id/messages",
    async ({ user, params, body, request, set }) => {
      if (!body.content.trim()) {
        throw new AppError("VALIDATION_ERROR", {
          message: "Message cannot be blank",
          details: { fields: [{ path: "/content", message: "Cannot be blank" }] },
        });
      }
      const idempotencyKey = requireIdempotencyKey(request);

      const idemp = await idempotencyService.begin(
        user.id,
        idempotencyKey,
        "POST",
        `/v1/conversations/${params.id}/messages`,
        body,
      );

      if (idemp.isReplay) {
        set.status = idemp.statusCode || 201;
        return idemp.responseBody;
      }

      try {
        const result = await conversationService.sendMessage({
          userId: user.id,
          conversationId: params.id,
          content: body.content,
          clientMessageId: body.clientMessageId,
          language: body.language,
          level: body.level,
        });

        await idempotencyService.complete(user.id, idempotencyKey, 201, result);

        set.status = 201;
        return result;
      } catch (err) {
        await idempotencyService.release(user.id, idempotencyKey);
        throw err;
      }
    },
    {
      params: idParams,
      body: t.Object({
        content: t.String({ minLength: 1, maxLength: MAX_CHAT_MESSAGE_CHARS }),
        clientMessageId: t.String({ minLength: 1, maxLength: 64 }),
        language: t.Optional(contentLanguageSchema),
        level: t.Optional(levelOrAutoSchema),
      }),
      detail: {
        tags: ["Chat"],
        summary: "Send message to study tutor and get synchronous answer",
        description: "Requires AI consent and an `Idempotency-Key` UUID header.",
      },
    },
  );
