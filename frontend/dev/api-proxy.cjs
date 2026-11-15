const http = require("node:http");

const API_PROXY_PREFIX = "/__study_api";

// A device that can reach Metro can use the local API through the same port.
// Only application API paths are forwarded to the fixed local backend.
function createApiProxyMiddleware(next, backendPort = 3000) {
  return (req, res) => {
    const path = (req.url || "").slice(API_PROXY_PREFIX.length);
    if (
      !req.url?.startsWith(API_PROXY_PREFIX) ||
      !(path.startsWith("/v1/") || path === "/health" || path === "/ready")
    ) {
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

    upstream.setTimeout(25000, () => upstream.destroy(new Error("Local API timeout")));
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
