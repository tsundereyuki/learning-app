const http = require("node:http");

const API_PROXY_PREFIX = "/__study_api";
// Idle timeout for the upstream socket. It must exceed the longest client
// timeout (180 s source uploads, 100 s chat replies in src/api/endpoints),
// otherwise the proxy aborts slow but valid requests with a 502.
const UPSTREAM_IDLE_TIMEOUT_MS = 190_000;

function isApiPath(path) {
  return path.startsWith("/v1/") || path === "/health" || path === "/ready";
}

// A device that can reach Metro can use the local API through the same port.
// Only application API paths are forwarded to the fixed local backend.
function createApiProxyMiddleware(next, backendPort = 3000) {
  return (req, res) => {
    const url = req.url || "";
    const path = url.slice(API_PROXY_PREFIX.length);
    if (!url.startsWith(API_PROXY_PREFIX) || !isApiPath(path)) {
      return next(req, res);
    }

    const upstream = http.request(
      {
        hostname: "127.0.0.1",
        port: backendPort,
        method: req.method,
        path,
        headers: {
          ...req.headers,
          host: `127.0.0.1:${backendPort}`,
          "x-forwarded-for": req.socket.remoteAddress || "127.0.0.1",
        },
      },
      (response) => {
        res.writeHead(response.statusCode || 502, response.headers);
        response.pipe(res);
        response.on("error", () => res.destroy());
      },
    );

    upstream.setTimeout(UPSTREAM_IDLE_TIMEOUT_MS, () =>
      upstream.destroy(new Error("Local API timeout")),
    );
    upstream.on("error", () => {
      if (res.headersSent) return res.destroy();
      res.writeHead(502, { "Content-Type": "application/json", "Cache-Control": "no-store" });
      res.end(
        JSON.stringify({
          error: {
            code: "NETWORK_ERROR",
            message: "Local API is unavailable",
            retryable: true,
            details: null,
          },
        }),
      );
    });
    req.on("aborted", () => upstream.destroy());
    res.on("close", () => {
      if (!res.writableEnded) upstream.destroy();
    });
    req.pipe(upstream);
  };
}

module.exports = { createApiProxyMiddleware };
