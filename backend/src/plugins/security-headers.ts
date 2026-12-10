import { Elysia } from "elysia";
import { env } from "../config/env.ts";

// API responses are JSON or user files: nothing should run scripts, embed or frame them.
const API_CSP = "default-src 'none'; frame-ancestors 'none'; base-uri 'none'";

/**
 * Sets security headers on request start (not after handling) so error responses get them too.
 * Authenticated API responses are private and must not be stored by shared caches.
 */
export const securityHeadersPlugin = new Elysia({ name: "security-headers" }).onRequest(
  ({ request, set }) => {
    const { pathname } = new URL(request.url);
    set.headers["X-Content-Type-Options"] = "nosniff";
    set.headers["Referrer-Policy"] = "no-referrer";
    set.headers["X-Frame-Options"] = "DENY";
    // The legacy XSS auditor is removed from browsers and can introduce leaks; disable it.
    set.headers["X-XSS-Protection"] = "0";
    if (env.NODE_ENV === "production") {
      set.headers["Strict-Transport-Security"] = "max-age=31536000; includeSubDomains";
    }
    // The Swagger UI needs its own scripts and styles.
    if (!pathname.startsWith("/docs")) {
      set.headers["Content-Security-Policy"] = API_CSP;
    }
    if (pathname.startsWith("/v1/")) {
      set.headers["Cache-Control"] = "no-store";
    }
  },
);
