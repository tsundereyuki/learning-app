import { Elysia, t } from "elysia";
import { AppError } from "../lib/errors.ts";
import { sha256 } from "../lib/hash.ts";
import { authPlugin } from "../plugins/auth.ts";
import { idempotencyService } from "../services/idempotency.ts";
import { serializeJob, serializeSource } from "../services/serializers.ts";
import { sourceService } from "../services/sources.ts";
import { idParams, paginationQuery, queryBoolean, requireIdempotencyKey } from "./schemas.ts";

const sourceStatus = t.Union([
  t.Literal("queued"),
  t.Literal("processing"),
  t.Literal("ready"),
  t.Literal("partial"),
  t.Literal("failed"),
]);
const sourceKind = t.Union([
  t.Literal("images"),
  t.Literal("txt"),
  t.Literal("pdf"),
  t.Literal("docx"),
]);

/** Normalises the multipart `files` field (one file or many) and rejects non-file entries. */
function uploadedFiles(value: unknown): File[] {
  const files = (Array.isArray(value) ? value : [value]).filter(
    (entry) => entry !== undefined && entry !== null && entry !== "",
  );
  if (files.length === 0) {
    throw new AppError("VALIDATION_ERROR", {
      message: "At least one file must be uploaded",
      details: { fields: [{ path: "/files", message: "Required" }] },
    });
  }
  if (!files.every((file): file is File => file instanceof Blob)) {
    throw new AppError("VALIDATION_ERROR", {
      message: "Every files entry must be a file",
      details: { fields: [{ path: "/files", message: "Expected file" }] },
    });
  }
  return files;
}

export const sourceRoutes = new Elysia({ prefix: "/v1/sources" })
  .use(authPlugin)
  .post(
    "",
    async ({ user, body, request, set }) => {
      if (!user.consent?.aiProcessing) {
        throw new AppError("CONSENT_REQUIRED");
      }
      const idempotencyKey = requireIdempotencyKey(request);

      const fileData = await Promise.all(
        uploadedFiles(body.files).map(async (file) => ({
          filename: file.name || "upload",
          bytes: new Uint8Array(await file.arrayBuffer()),
          mime: file.type || "application/octet-stream",
        })),
      );

      // The fingerprint covers file contents, so a retry with different files is not replayed.
      const idemp = await idempotencyService.begin(user.id, idempotencyKey, "POST", "/v1/sources", {
        files: fileData.map((f) => ({ name: f.filename, sha256: sha256(f.bytes) })),
        title: body.title,
        language: body.language,
      });

      if (idemp.isReplay) {
        set.status = idemp.statusCode || 202;
        return idemp.responseBody;
      }

      try {
        const result = await sourceService.createSource({
          userId: user.id,
          files: fileData,
          title: body.title?.trim() || undefined,
          language: body.language,
        });

        const responsePayload = {
          source: serializeSource(result.source),
          job: serializeJob(result.job),
        };

        await idempotencyService.complete(user.id, idempotencyKey, 202, responsePayload);

        set.status = 202;
        set.headers.Location = `/v1/sources/${result.source.id}`;
        return responsePayload;
      } catch (err) {
        await idempotencyService.release(user.id, idempotencyKey);
        throw err;
      }
    },
    {
      body: t.Object({
        files: t.Any(),
        title: t.Optional(t.String({ maxLength: 120 })),
        language: t.Optional(t.Union([t.Literal("th"), t.Literal("en")])),
      }),
      detail: {
        tags: ["Sources"],
        summary: "Upload new source documents or photos",
        description:
          "Multipart upload. Requires AI consent and an `Idempotency-Key` UUID header. Returns 202 with the processing job.",
      },
    },
  )
  .get(
    "",
    async ({ user, query }) => {
      const res = await sourceService.listSources({
        userId: user.id,
        status: query.status,
        kind: query.kind,
        q: query.q?.trim() || undefined,
        limit: query.limit,
        cursor: query.cursor,
      });

      return { items: res.items.map(serializeSource), nextCursor: res.nextCursor };
    },
    {
      query: t.Object({
        status: t.Optional(sourceStatus),
        kind: t.Optional(sourceKind),
        q: t.Optional(t.String({ maxLength: 200 })),
        ...paginationQuery,
      }),
      detail: { tags: ["Sources"], summary: "List user sources (newest first)" },
    },
  )
  .get(
    "/:id",
    async ({ user, params }) => serializeSource(await sourceService.getSource(user.id, params.id)),
    {
      params: idParams,
      detail: { tags: ["Sources"], summary: "Get source by ID" },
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
      return serializeSource(await sourceService.updateSource(user.id, params.id, title));
    },
    {
      params: idParams,
      body: t.Object({ title: t.String({ minLength: 1, maxLength: 120 }) }),
      detail: { tags: ["Sources"], summary: "Update source title" },
    },
  )
  .get(
    "/:id/files/:index",
    async ({ user, params }) => {
      const file = await sourceService.getSourceFile(user.id, params.id, params.index);
      return new Response(file.bytes as ConstructorParameters<typeof Response>[0], {
        headers: {
          "Content-Type": file.mime,
          "Content-Disposition": "inline",
          "Cache-Control": "private, no-store",
        },
      });
    },
    {
      params: t.Object({
        id: idParams.properties.id,
        index: t.Numeric({ minimum: 0, multipleOf: 1 }),
      }),
      detail: { tags: ["Sources"], summary: "Get raw or preview file for source" },
    },
  )
  .get(
    "/:id/text",
    async ({ user, params, query }) =>
      sourceService.getSourceText({
        userId: user.id,
        sourceId: params.id,
        limit: query.limit,
        cursor: query.cursor,
      }),
    {
      params: idParams,
      query: t.Object(paginationQuery),
      detail: { tags: ["Sources"], summary: "Get extracted text chunks in order" },
    },
  )
  .post(
    "/:id/retry",
    async ({ user, params, set }) => {
      const result = await sourceService.retrySource(user.id, params.id);
      set.status = 202;
      return {
        source: serializeSource(result.source),
        job: serializeJob(result.job),
      };
    },
    {
      params: idParams,
      detail: { tags: ["Sources"], summary: "Retry failed or partial source processing" },
    },
  )
  .delete(
    "/:id",
    async ({ user, params, query, set }) => {
      await sourceService.deleteSource(user.id, params.id, query.keepMaterials === "true");
      set.status = 204;
      return null;
    },
    {
      params: idParams,
      query: t.Object({ keepMaterials: queryBoolean }),
      detail: { tags: ["Sources"], summary: "Delete source and files" },
    },
  );
