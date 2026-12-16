import { cors } from "@elysiajs/cors";
import { Elysia } from "elysia";
import { env } from "./config/env.ts";
import { errorsPlugin } from "./plugins/errors.ts";
import { createOpenApiPlugin } from "./plugins/openapi.ts";
import { rateLimitPlugin } from "./plugins/rate-limit.ts";
import { requestIdPlugin } from "./plugins/request-id.ts";
import { requestLogPlugin } from "./plugins/request-log.ts";
import { securityHeadersPlugin } from "./plugins/security-headers.ts";
import { clerkAuthRoutes } from "./routes/clerk-auth.ts";
import { conversationRoutes } from "./routes/conversations.ts";
import { healthRoutes } from "./routes/health.ts";
import { homeRoutes } from "./routes/home.ts";
import { jobRoutes } from "./routes/jobs.ts";
import { materialRoutes } from "./routes/materials.ts";
import { meRoutes } from "./routes/me.ts";
import { metaRoutes } from "./routes/meta.ts";
import { sourceRoutes } from "./routes/sources.ts";
import { studyRoutes } from "./routes/study.ts";

/** Parses CORS_ORIGINS. An empty value allows any origin (bearer tokens, no cookies). */
export function parseCorsOrigins(value: string): string[] | true {
  const origins = value
    .split(",")
    .map((origin) => origin.trim().replace(/\/+$/, ""))
    .filter(Boolean);
  return origins.length > 0 ? origins : true;
}

function corsPlugin() {
  return cors({
    origin: parseCorsOrigins(env.CORS_ORIGINS),
    // Authentication uses the Authorization header, never cookies.
    credentials: false,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: [
      "Authorization",
      "Content-Type",
      "Accept-Language",
      "Idempotency-Key",
      "X-Request-Id",
    ],
    exposeHeaders: [
      "X-Request-Id",
      "Retry-After",
      "Location",
      "RateLimit-Limit",
      "RateLimit-Remaining",
      "RateLimit-Reset",
    ],
    maxAge: 600,
  });
}

export function createServerApp() {
  const app = new Elysia()
    // Cross-cutting concerns first, so they also apply to errors and unmatched routes.
    .use(errorsPlugin)
    .use(requestIdPlugin)
    .use(securityHeadersPlugin)
    .use(requestLogPlugin)
    .use(corsPlugin())
    .use(rateLimitPlugin);

  if (env.DOCS_ENABLED) {
    app.use(createOpenApiPlugin());
  }

  return app
    .use(healthRoutes)
    .use(metaRoutes)
    .use(clerkAuthRoutes)
    .use(meRoutes)
    .use(homeRoutes)
    .use(sourceRoutes)
    .use(materialRoutes)
    .use(jobRoutes)
    .use(conversationRoutes)
    .use(studyRoutes);
}
