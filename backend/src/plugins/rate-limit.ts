import { Elysia } from "elysia";
import { env } from "../config/env.ts";
import { AppError } from "../lib/errors.ts";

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
    for (const [ip, record] of store) if (now > record.resetAt) store.delete(ip);
  }
}

function clientIp(request: Request): string {
  return (
    request.headers.get("x-forwarded-for")?.split(",")[0].trim() ||
    request.headers.get("x-real-ip") ||
    "127.0.0.1"
  );
}

export const rateLimitPlugin = new Elysia({ name: "rate-limit" }).onBeforeHandle(
  { as: "global" },
  ({ request, set }) => {
    const ip = clientIp(request);
    const isAuth = new URL(request.url).pathname.startsWith("/v1/auth/");
    const limit = isAuth ? env.RATE_LIMIT_AUTH_PER_MIN : env.RATE_LIMIT_GENERAL_PER_MIN;
    const store = isAuth ? authLimits : generalLimits;

    const now = Date.now();
    sweepExpired(now);
    const record = store.get(ip);

    if (!record || now > record.resetAt) {
      store.set(ip, { count: 1, resetAt: now + WINDOW_MS });
      return;
    }

    record.count++;
    if (record.count > limit) {
      const retryAfterSec = Math.ceil((record.resetAt - now) / 1000);
      set.headers["Retry-After"] = retryAfterSec.toString();
      throw new AppError("RATE_LIMITED", {
        message: "Rate limit exceeded",
        details: { retryAfterSec },
      });
    }
  },
);
