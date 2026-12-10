import { Elysia } from "elysia";
import { env } from "../config/env.ts";
import { logger } from "../lib/logger.ts";
import { currentRequestId } from "./request-id.ts";

const startedAt = new WeakMap<Request, number>();

/**
 * One structured access-log line per request: method, path (never the query string, which can
 * hold search terms), status and duration. Disabled in tests to keep output readable.
 */
export const requestLogPlugin = new Elysia({ name: "request-log" })
  .onRequest(({ request }) => {
    startedAt.set(request, performance.now());
  })
  .onAfterResponse({ as: "global" }, ({ request, set }) => {
    if (env.NODE_ENV === "test") return;
    const { pathname } = new URL(request.url);
    if (pathname === "/health") return;
    const start = startedAt.get(request);
    logger.info("request", {
      requestId: currentRequestId(set.headers),
      method: request.method,
      route: pathname,
      status: typeof set.status === "number" ? set.status : undefined,
      durationMs: start === undefined ? undefined : Math.round(performance.now() - start),
    });
  });
