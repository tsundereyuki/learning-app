import { cors } from "@elysiajs/cors";
import { Elysia } from "elysia";
import { env } from "./config/env.ts";
import { errorsPlugin } from "./plugins/errors.ts";
import { createOpenApiPlugin } from "./plugins/openapi.ts";
import { rateLimitPlugin } from "./plugins/rate-limit.ts";
import { requestIdPlugin } from "./plugins/request-id.ts";
import { securityHeadersPlugin } from "./plugins/security-headers.ts";
import { authRoutes } from "./routes/auth.ts";
import { clerkAuthRoutes } from "./routes/clerk-auth.ts";
import { conversationRoutes } from "./routes/conversations.ts";
import { healthRoutes } from "./routes/health.ts";
import { homeRoutes } from "./routes/home.ts";
import { jobRoutes } from "./routes/jobs.ts";
import { materialRoutes } from "./routes/materials.ts";
import { meRoutes } from "./routes/me.ts";
import { metaRoutes } from "./routes/meta.ts";
import { socialAuthRoutes } from "./routes/social-auth.ts";
import { sourceRoutes } from "./routes/sources.ts";
import { studyRoutes } from "./routes/study.ts";

export function createServerApp() {
  const app = new Elysia();

  // Security headers & Request-ID
  app.use(requestIdPlugin);
  app.use(securityHeadersPlugin);
  app.use(rateLimitPlugin);
  app.use(errorsPlugin);

  // CORS
  if (env.CORS_ORIGINS) {
    const origins = env.CORS_ORIGINS.split(",").map((o) => o.trim());
    app.use(cors({ origin: origins }));
  } else {
    app.use(cors());
  }

  // Swagger / OpenAPI documentation
  if (env.DOCS_ENABLED) {
    app.use(createOpenApiPlugin());
  }

  // Mount routes
  app.use(healthRoutes);
  app.use(metaRoutes);
  app.use(authRoutes);
  app.use(clerkAuthRoutes);
  app.use(socialAuthRoutes);
  app.use(meRoutes);
  app.use(homeRoutes);
  app.use(sourceRoutes);
  app.use(materialRoutes);
  app.use(jobRoutes);
  app.use(conversationRoutes);
  app.use(studyRoutes);

  return app;
}
