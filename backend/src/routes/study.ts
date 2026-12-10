import { Elysia, t } from "elysia";
import { authPlugin } from "../plugins/auth.ts";
import { studyService } from "../services/study.ts";
import { idParams, paginationQuery } from "./schemas.ts";

export const studyRoutes = new Elysia({ prefix: "/v1/study-sessions" })
  .use(authPlugin)
  .post(
    "",
    async ({ user, body, set }) => {
      const session = await studyService.createSession(user.id, body.materialId, body.mode);
      set.status = 201;
      return session;
    },
    {
      body: t.Object({
        materialId: t.String({ minLength: 1, maxLength: 64 }),
        mode: t.Union([t.Literal("flashcards"), t.Literal("quiz")]),
      }),
      detail: { tags: ["Study"], summary: "Start a new flashcard or quiz study session" },
    },
  )
  .get(
    "",
    async ({ user, query }) =>
      studyService.listSessions({
        userId: user.id,
        materialId: query.materialId,
        limit: query.limit,
        cursor: query.cursor,
      }),
    {
      query: t.Object({
        materialId: t.Optional(t.String({ minLength: 1, maxLength: 64 })),
        ...paginationQuery,
      }),
      detail: { tags: ["Study"], summary: "List user study sessions (newest first)" },
    },
  )
  .get("/:id", async ({ user, params }) => studyService.getSession(user.id, params.id), {
    params: idParams,
    detail: { tags: ["Study"], summary: "Get study session details and answer records" },
  })
  .post(
    "/:id/answers",
    async ({ user, params, body }) =>
      studyService.recordAnswer({
        userId: user.id,
        sessionId: params.id,
        itemId: body.itemId,
        rating: body.rating,
        choiceId: body.choiceId,
        text: body.text,
      }),
    {
      params: idParams,
      body: t.Object({
        itemId: t.String({ minLength: 1, maxLength: 64 }),
        rating: t.Optional(
          t.Union([t.Literal("again"), t.Literal("hard"), t.Literal("good"), t.Literal("easy")]),
        ),
        choiceId: t.Optional(t.String({ maxLength: 64 })),
        text: t.Optional(t.String({ maxLength: 2000 })),
      }),
      detail: { tags: ["Study"], summary: "Submit answer for flashcard or quiz question" },
    },
  )
  .post(
    "/:id/complete",
    async ({ user, params }) => studyService.completeSession(user.id, params.id),
    {
      params: idParams,
      detail: { tags: ["Study"], summary: "Complete study session and compute final score" },
    },
  );
