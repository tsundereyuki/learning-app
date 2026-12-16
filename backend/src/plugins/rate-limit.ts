import { Elysia } from "elysia";
import { env } from "../config/env.ts";
import { AppError, resolveErrorLanguage } from "../lib/errors.ts";
import { currentRequestId } from "./request-id.ts";

interface RateLimitRecord {
  count: number;
  resetAt: number;
}

const WINDOW_MS = 60_000;
const generalLimits = new Map<string, RateLimitRecord>();
const authLimits = new Map<string, RateLimitRecord>();
let nextSweepAt = 0;

// Drop expired windows so the maps don't grow with every client address ever seen.
function sweepExpired(now: number) {
  if (now < nextSweepAt) return;
  nextSweepAt = now + WINDOW_MS;
  for (const store of [generalLimits, authLimits]) {
    for (const [ip, record] of store) if (now >= record.resetAt) store.delete(ip);
  }
}

type RequestIpServer = { requestIP?: (request: Request) => { address: string } | null } | null;

/**
 * The client address used as the rate-limit key. Forwarding headers are only honoured behind a
 * trusted proxy (TRUST_PROXY=true); otherwise any client could rotate them to evade the limit.
 */
export function clientIp(request: Request, server: RequestIpServer, trustProxy: boolean): string {
  if (trustProxy) {
    const forwarded =
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      request.headers.get("x-real-ip")?.trim();
    if (forwarded) return forwarded;
  }
  return server?.requestIP?.(request)?.address || "unknown";
}

/** Resets all counters. Intended for tests. */
export function resetRateLimits() {
  generalLimits.clear();
  authLimits.clear();
  nextSweepAt = 0;
}

/**
 * Runs on request start, before routing and authentication, so floods are rejected before they
 * reach the identity provider or the database.
 */
export const rateLimitPlugin = new Elysia({ name: "rate-limit" }).onRequest(
  ({ request, server, set }) => {
    // CORS preflights carry no credentials and would otherwise halve the effective limit.
    if (request.method === "OPTIONS") return;

    const ip = clientIp(request, server as RequestIpServer, env.TRUST_PROXY);
    const isAuth = new URL(request.url).pathname.startsWith("/v1/auth/");
    const limit = isAuth ? env.RATE_LIMIT_AUTH_PER_MIN : env.RATE_LIMIT_GENERAL_PER_MIN;
    const store = isAuth ? authLimits : generalLimits;

    const now = Date.now();
    sweepExpired(now);
    let record = store.get(ip);
    if (!record || now >= record.resetAt) {
      record = { count: 0, resetAt: now + WINDOW_MS };
      store.set(ip, record);
    }
    record.count++;

    const resetSec = Math.max(1, Math.ceil((record.resetAt - now) / 1000));
    set.headers["RateLimit-Limit"] = String(limit);
    set.headers["RateLimit-Remaining"] = String(Math.max(0, limit - record.count));
    set.headers["RateLimit-Reset"] = String(resetSec);

    if (record.count > limit) {
      set.headers["Retry-After"] = String(resetSec);
      // Errors thrown from onRequest bypass the error handler's status, so respond directly.
      const error = new AppError("RATE_LIMITED", { details: { retryAfterSec: resetSec } });
      set.status = error.httpStatus;
      return error.toResponse(
        resolveErrorLanguage(request.headers.get("accept-language")),
        currentRequestId(set.headers),
      );
    }
  },
);
