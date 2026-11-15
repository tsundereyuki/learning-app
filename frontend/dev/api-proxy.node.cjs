const assert = require("node:assert/strict");
const { createServer, request } = require("node:http");
const { test } = require("node:test");
const { createApiProxyMiddleware } = require("./api-proxy.cjs");

async function listen(server) {
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  return server.address().port;
}

async function close(server) {
  await new Promise((resolve, reject) =>
    server.close((error) => (error ? reject(error) : resolve())),
  );
}

function send(port, path, body = "") {
  return new Promise((resolve, reject) => {
    const req = request(
      {
        hostname: "127.0.0.1",
        port,
        path,
        method: body ? "POST" : "GET",
        agent: false,
        headers: { Authorization: "Bearer example", "Content-Type": "application/json" },
      },
      (res) => {
        const chunks = [];
        res.on("data", (chunk) => chunks.push(chunk));
        res.on("end", () =>
          resolve({ status: res.statusCode, body: Buffer.concat(chunks).toString() }),
        );
      },
    );
    req.on("error", reject);
    req.end(body);
  });
}

test("forwards API authentication and bodies while preserving Metro routes", async () => {
  const backend = createServer((req, res) => {
    const chunks = [];
    req.on("data", (chunk) => chunks.push(chunk));
    req.on("end", () => {
      res.writeHead(201, { "Content-Type": "application/json" });
      res.end(
        JSON.stringify({
          path: req.url,
          authorization: req.headers.authorization,
          body: Buffer.concat(chunks).toString(),
        }),
      );
    });
  });
  const backendPort = await listen(backend);
  const metro = createServer(
    createApiProxyMiddleware((_req, res) => res.end("Metro"), backendPort),
  );
  const metroPort = await listen(metro);
  try {
    const result = await send(
      metroPort,
      "/__study_api/v1/auth/clerk/exchange?test=1",
      '{"token":"proof"}',
    );
    assert.equal(result.status, 201);
    assert.deepEqual(JSON.parse(result.body), {
      path: "/v1/auth/clerk/exchange?test=1",
      authorization: "Bearer example",
      body: '{"token":"proof"}',
    });
    assert.equal((await send(metroPort, "/status")).body, "Metro");
    assert.equal((await send(metroPort, "/__study_api/not-an-api-path")).body, "Metro");
  } finally {
    await close(metro);
    await close(backend);
  }
});

test("returns a retryable JSON error when the local backend is offline", async () => {
  const unavailable = createServer();
  const port = await listen(unavailable);
  await close(unavailable);
  const metro = createServer(createApiProxyMiddleware(() => {}, port));
  const metroPort = await listen(metro);
  try {
    const result = await send(metroPort, "/__study_api/v1/auth/clerk/config");
    assert.equal(result.status, 502);
    assert.equal(JSON.parse(result.body).error.code, "NETWORK_ERROR");
    assert.equal(JSON.parse(result.body).error.retryable, true);
  } finally {
    await close(metro);
  }
});
