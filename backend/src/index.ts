import { lt, lte } from "drizzle-orm";
import { createServerApp } from "./app.ts";
import { env } from "./config/env.ts";
import { getDb, schema } from "./db/client.ts";
import { logger } from "./lib/logger.ts";
import { worker } from "./worker/loop.ts";

const HOUR_MS = 60 * 60 * 1000;
const SHUTDOWN_TIMEOUT_MS = 10_000;
// Room for multipart framing and text fields on top of the largest allowed upload.
const MULTIPART_OVERHEAD_BYTES = 1024 * 1024;

/** Largest request body the server accepts: one document, or a full set of images. */
function maxRequestBodySize(): number {
  return (
    Math.max(env.MAX_DOCUMENT_BYTES, env.MAX_IMAGE_BYTES * env.MAX_IMAGES_PER_SOURCE) +
    MULTIPART_OVERHEAD_BYTES
  );
}

async function runHousekeeping() {
  try {
    const db = getDb();
    // Idempotency keys only need to outlive client retries (24h).
    await db
      .delete(schema.idempotencyKeys)
      .where(lt(schema.idempotencyKeys.createdAt, new Date(Date.now() - 24 * HOUR_MS)));
    // Legacy refresh tokens from the pre-Clerk auth flow.
    await db.delete(schema.refreshTokens).where(lte(schema.refreshTokens.expiresAt, new Date()));
    logger.info("Housekeeping cycle completed");
  } catch (err) {
    logger.warn("Housekeeping failed", { error: err instanceof Error ? err.message : String(err) });
  }
}

async function bootstrap() {
  logger.info("Booting NoteSpark API server...", {
    nodeEnv: env.NODE_ENV,
    port: env.PORT,
    aiMode: env.AI_MODE,
  });

  await runHousekeeping();
  const housekeeping = setInterval(runHousekeeping, HOUR_MS);

  if (env.WORKER_ENABLED) {
    worker.start();
  }

  const app = createServerApp();
  app.listen({ port: env.PORT, maxRequestBodySize: maxRequestBodySize() }, () => {
    logger.info(`Server listening on ${env.PUBLIC_BASE_URL} (Port ${env.PORT})`);
    if (env.DOCS_ENABLED) {
      logger.info(`Swagger documentation available at ${env.PUBLIC_BASE_URL}/docs`);
    }
  });

  let shuttingDown = false;
  const shutdown = async () => {
    if (shuttingDown) return;
    shuttingDown = true;
    logger.info("Shutting down server...");
    clearInterval(housekeeping);
    // Let in-flight jobs return to the queue, but never let a hung job block exit.
    await Promise.race([
      worker
        .stop()
        .catch((err) => logger.warn("Worker stop failed", { error: (err as Error)?.message })),
      Bun.sleep(SHUTDOWN_TIMEOUT_MS).then(() => logger.warn("Worker stop timed out")),
    ]);
    process.exit(0);
  };
  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
  process.on("unhandledRejection", (reason) => {
    logger.error("Unhandled promise rejection", {
      error: reason instanceof Error ? reason.message : String(reason),
      stack: reason instanceof Error ? reason.stack : undefined,
    });
  });
}

bootstrap().catch((err) => {
  logger.error("Failed to start server", { error: err.message, stack: err.stack });
  process.exit(1);
});
