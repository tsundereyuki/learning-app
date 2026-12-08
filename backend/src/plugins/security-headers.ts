import { Elysia } from "elysia";

// Set on request start (not after handling) so error responses get the headers as well.
export const securityHeadersPlugin = new Elysia({ name: "security-headers" }).onRequest(
  ({ set }) => {
    set.headers["X-Content-Type-Options"] = "nosniff";
    set.headers["Referrer-Policy"] = "no-referrer";
    set.headers["X-Frame-Options"] = "DENY";
    set.headers["X-XSS-Protection"] = "1; mode=block";
  },
);
