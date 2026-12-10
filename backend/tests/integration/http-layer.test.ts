import { afterEach, describe, expect, it } from "bun:test";
import { createServerApp, parseCorsOrigins } from "../../src/app.ts";
import { AppError, resolveErrorLanguage } from "../../src/lib/errors.ts";
import { bearerToken } from "../../src/plugins/auth.ts";
import { clientIp, resetRateLimits } from "../../src/plugins/rate-limit.ts";

const app = createServerApp();
const VALID_ID = "3f0c2b9e-8a41-4c7d-9f2e-1b5a6c7d8e9f";

describe("HTTP layer", () => {
  afterEach(() => resetRateLimits());

  it("returns a localized JSON 404 with request ID for unknown routes", async () => {
    const res = await app.handle(
      new Request("http://localhost/v1/nope", {
        headers: { "accept-language": "en-US,en;q=0.9", "x-request-id": VALID_ID },
      }),
    );
    expect(res.status).toBe(404);
    expect(res.headers.get("x-request-id")).toBe(VALID_ID);
    const body = (await res.json()) as any;
    expect(body.error.code).toBe("NOT_FOUND");
    expect(body.error.message).toBe("Route not found");
    expect(body.error.requestId).toBe(VALID_ID);
  });

  it("replaces malformed request IDs and sets security headers", async () => {
    const res = await app.handle(
      new Request("http://localhost/v1/meta", { headers: { "x-request-id": "not-a-uuid" } }),
    );
    expect(res.status).toBe(200);
    const id = res.headers.get("x-request-id");
    expect(id).toBeTruthy();
    expect(id).not.toBe("not-a-uuid");
    expect(res.headers.get("x-content-type-options")).toBe("nosniff");
    expect(res.headers.get("content-security-policy")).toContain("default-src 'none'");
    expect(res.headers.get("cache-control")).toBe("no-store");
    expect(res.headers.get("ratelimit-limit")).toBeTruthy();
  });

  it("answers CORS preflight without credentials and exposes request headers", async () => {
    const res = await app.handle(
      new Request("http://localhost/v1/sources", {
        method: "OPTIONS",
        headers: {
          origin: "http://localhost:8081",
          "access-control-request-method": "POST",
          "access-control-request-headers": "authorization,idempotency-key",
        },
      }),
    );
    expect(res.status).toBeLessThan(300);
    expect(res.headers.get("access-control-allow-origin")).toBe("http://localhost:8081");
    expect(res.headers.get("access-control-allow-credentials")).toBeNull();
    expect(res.headers.get("access-control-allow-headers")?.toLowerCase()).toContain(
      "idempotency-key",
    );
  });

  it("rejects requests without a bearer token before validation", async () => {
    const res = await app.handle(
      new Request("http://localhost/v1/sources?limit=abc", {
        headers: { authorization: "Basic abc" },
      }),
    );
    expect(res.status).toBe(401);
    const body = (await res.json()) as any;
    expect(body.error.code).toBe("UNAUTHENTICATED");
    // Thai is the default language and the English developer message is not leaked.
    expect(body.error.message).toBe(new AppError("UNAUTHENTICATED").localizedMessage("th"));
  });

  it("rate limits per client and reports Retry-After", async () => {
    let last: Response | undefined;
    for (let i = 0; i < 200; i++) {
      last = await app.handle(new Request("http://localhost/health"));
      if (last.status === 429) break;
    }
    expect(last?.status).toBe(429);
    expect(Number(last?.headers.get("retry-after"))).toBeGreaterThan(0);
    const body = (await last!.json()) as any;
    expect(body.error.code).toBe("RATE_LIMITED");
    expect(body.error.retryable).toBe(true);
  });
});

describe("HTTP helpers", () => {
  it("parses bearer tokens case-insensitively", () => {
    expect(bearerToken("Bearer abc.def")).toBe("abc.def");
    expect(bearerToken("bearer   abc")).toBe("abc");
    expect(bearerToken("Bearer ")).toBeNull();
    expect(bearerToken("Basic abc")).toBeNull();
    expect(bearerToken(null)).toBeNull();
  });

  it("only trusts forwarding headers behind a proxy", () => {
    const request = new Request("http://localhost/", {
      headers: { "x-forwarded-for": "203.0.113.7, 10.0.0.1" },
    });
    const server = { requestIP: () => ({ address: "10.0.0.1" }) };
    expect(clientIp(request, server, false)).toBe("10.0.0.1");
    expect(clientIp(request, server, true)).toBe("203.0.113.7");
    expect(clientIp(request, null, false)).toBe("unknown");
  });

  it("parses CORS origins", () => {
    expect(parseCorsOrigins("")).toBe(true);
    expect(parseCorsOrigins(" https://a.example/ , https://b.example")).toEqual([
      "https://a.example",
      "https://b.example",
    ]);
  });

  it("localizes custom error messages by script", () => {
    const err = new AppError("NOT_FOUND", { message: "Source not found" });
    expect(err.localizedMessage("en")).toBe("Source not found");
    expect(err.localizedMessage("th")).toBe(new AppError("NOT_FOUND").localizedMessage("th"));
    expect(resolveErrorLanguage("th-TH,en;q=0.8")).toBe("th");
    expect(resolveErrorLanguage("EN-gb")).toBe("en");
    expect(resolveErrorLanguage(null)).toBe("th");
  });
});
