import { Elysia, t } from "elysia";
import { AppError } from "../lib/errors.ts";
import { authPlugin } from "../plugins/auth.ts";
import { idempotencyService } from "../services/idempotency.ts";
import { materialService } from "../services/materials.ts";
import { serializeJob, serializeMaterial } from "../services/serializers.ts";
import {
  contentLanguageSchema,
  idParams,
  levelOrAutoSchema,
  paginationQuery,
  parseQueryBoolean,
  queryBoolean,
  requireIdempotencyKey,
} from "./schemas.ts";

const materialType = t.Union([t.Literal("summary"), t.Literal("flashcards"), t.Literal("quiz")]);
const pageNumber = t.Integer({ minimum: 1 });

const createMaterialBody = t.Object({
  type: materialType,
  sourceId: t.String({ minLength: 1, maxLength: 64 }),
  title: t.Optional(t.String({ maxLength: 120 })),
  options: t.Optional(
    t.Object({
      language: t.Optional(contentLanguageSchema),
      level: t.Optional(levelOrAutoSchema),
      pageRange: t.Optional(t.Union([t.Object({ from: pageNumber, to: pageNumber }), t.Null()])),
      length: t.Optional(t.Union([t.Literal("short"), t.Literal("medium"), t.Literal("detailed")])),
      count: t.Optional(t.Integer({ minimum: 1, maximum: 50 })),
      difficulty: t.Optional(
        t.Union([t.Literal("easy"), t.Literal("medium"), t.Literal("hard"), t.Literal("mixed")]),
      ),
      questionTypes: t.Optional(
        t.Array(
          t.Union([
            t.Literal("multiple_choice"),
            t.Literal("true_false"),
            t.Literal("short_answer"),
          ]),
          { minItems: 1, uniqueItems: true },
        ),
      ),
    }),
  ),
});

export const materialRoutes = new Elysia({ prefix: "/v1/materials" })
  .use(authPlugin)
  .post(
    "",
    async ({ user, body, request, set }) => {
      const range = body.options?.pageRange;
      if (range && range.from > range.to) {
        throw new AppError("VALIDATION_ERROR", {
          message: "pageRange.from must not be greater than pageRange.to",
          details: { fields: [{ path: "/options/pageRange", message: "from must be <= to" }] },
        });
      }
      const idempotencyKey = requireIdempotencyKey(request);

      const idemp = await idempotencyService.begin(
        user.id,
        idempotencyKey,
        "POST",
        "/v1/materials",
        body,
      );

      if (idemp.isReplay) {
        set.status = idemp.statusCode || 202;
        return idemp.responseBody;
      }

      try {
        const result = await materialService.createMaterial({
          userId: user.id,
          type: body.type,
          sourceId: body.sourceId,
          title: body.title?.trim() || undefined,
          options: body.options || {},
        });

        const responsePayload = { job: serializeJob(result.job) };

        await idempotencyService.complete(user.id, idempotencyKey, 202, responsePayload);

        set.status = 202;
        return responsePayload;
      } catch (err) {
        await idempotencyService.release(user.id, idempotencyKey);
        throw err;
      }
    },
    {
      body: createMaterialBody,
      detail: {
        tags: ["Materials"],
        summary: "Request AI generation of study material",
        description:
          "Requires AI consent and an `Idempotency-Key` UUID header. Returns 202 with the generation job.",
      },
    },
  )
  .get(
    "",
    async ({ user, query }) => {
      const res = await materialService.listMaterials({
        userId: user.id,
        type: query.type,
        sourceId: query.sourceId,
        saved: parseQueryBoolean(query.saved),
        q: query.q?.trim() || undefined,
        limit: query.limit,
        cursor: query.cursor,
      });

      return { items: res.items.map(serializeMaterial), nextCursor: res.nextCursor };
    },
    {
      query: t.Object({
        type: t.Optional(materialType),
        sourceId: t.Optional(t.String({ minLength: 1, maxLength: 64 })),
        saved: queryBoolean,
        q: t.Optional(t.String({ maxLength: 200 })),
        ...paginationQuery,
      }),
      detail: { tags: ["Materials"], summary: "List user study materials (summary view)" },
    },
  )
  .get(
    "/:id",
    async ({ user, params }) =>
      serializeMaterial(await materialService.getMaterial(user.id, params.id)),
    {
      params: idParams,
      detail: { tags: ["Materials"], summary: "Get full material content by ID" },
    },
  )
  .patch(
    "/:id",
    async ({ user, params, body }) => {
      const title = body.title?.trim();
      if (body.title !== undefined && !title) {
        throw new AppError("VALIDATION_ERROR", {
          message: "Title cannot be blank",
          details: { fields: [{ path: "/title", message: "Cannot be blank" }] },
        });
      }
      const updated = await materialService.updateMaterial({
        userId: user.id,
        materialId: params.id,
        title,
        isSaved: body.isSaved,
      });
      return serializeMaterial(updated);
    },
    {
      params: idParams,
      body: t.Object({
        title: t.Optional(t.String({ maxLength: 120 })),
        isSaved: t.Optional(t.Boolean()),
      }),
      detail: { tags: ["Materials"], summary: "Update material title or bookmark status" },
    },
  )
  .delete(
    "/:id",
    async ({ user, params, set }) => {
      await materialService.deleteMaterial(user.id, params.id);
      set.status = 204;
      return null;
    },
    {
      params: idParams,
      detail: { tags: ["Materials"], summary: "Delete study material" },
    },
  )
  .get(
    "/:id/flashcard-progress",
    async ({ user, params }) => materialService.getFlashcardProgress(user.id, params.id),
    {
      params: idParams,
      detail: {
        tags: ["Materials"],
        summary: "Get spaced repetition Leitner progress for flashcard deck",
      },
    },
  );
