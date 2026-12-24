const assert = require("node:assert/strict");
const http = require("node:http");
const path = require("node:path");
const test = require("node:test");
const { createServer } = require(path.join(__dirname, "..", "scripts", "serve-local.js"));

function listen(server) {
  return new Promise(resolve => server.listen(0, "127.0.0.1", () => resolve(server.address().port)));
}

function close(server) {
  return new Promise(resolve => server.close(() => resolve()));
}

async function waitFor(check, timeoutMs = 2000) {
  const until = Date.now() + timeoutMs;
  while (Date.now() < until) {
    if (check()) return true;
    await new Promise(resolve => setTimeout(resolve, 10));
  }
  return check();
}

async function makeProxy(upstream, logs) {
  const upstreamPort = await listen(upstream);
  const proxy = createServer({
    upstream: `http://127.0.0.1:${upstreamPort}/api/`,
    token: "test-token",
    log: line => logs.push(line),
  });
  return { proxy, proxyPort: await listen(proxy) };
}

test("the local FreeAI proxy logs a slow stream browser disconnect", async () => {
  const logs = [];
  const upstream = http.createServer((req, res) => {
    res.writeHead(200, { "content-type": "text/event-stream" });
    res.write("data: first\n\n");
    const timer = setInterval(() => {
      if (!res.destroyed) res.write("data: tick\n\n");
    }, 25);
    res.on("close", () => clearInterval(timer));
  });
  const { proxy, proxyPort } = await makeProxy(upstream, logs);
  try {
    await new Promise(resolve => {
      const req = http.request({
        host: "127.0.0.1", port: proxyPort, path: "/freeai-api/v1/chat/completions?slow", method: "POST",
        headers: { "Content-Type": "application/json" },
      }, res => {
        res.resume();
        res.once("data", () => { req.destroy(); resolve(); });
        res.on("error", resolve);
      });
      req.on("error", resolve);
      req.end("{}");
    });
    assert.ok(await waitFor(() => logs.some(line => line.endsWith("-> client disconnected"))),
      "the proxy logs the browser disconnect: " + JSON.stringify(logs));
    assert.ok(logs.some(line => line.endsWith("-> 200")), "the response headers are logged");
    assert.ok(!logs.some(line => /upstream (aborted|response error|closed before end)/.test(line)),
      "follow-on upstream close logs are suppressed after a client disconnect: " + JSON.stringify(logs));
  } finally {
    await close(proxy);
    await close(upstream);
  }
});

test("the local FreeAI proxy logs an upstream reset during a stream", async () => {
  const logs = [];
  const upstream = http.createServer((req, res) => {
    res.writeHead(200, { "content-type": "text/event-stream" });
    res.write("data: partial\n\n");
    setTimeout(() => res.destroy(), 30);
  });
  const { proxy, proxyPort } = await makeProxy(upstream, logs);
  try {
    await new Promise(resolve => {
      const req = http.request({
        host: "127.0.0.1", port: proxyPort, path: "/freeai-api/v1/chat/completions?reset", method: "POST",
        headers: { "Content-Type": "application/json" },
      }, res => {
        res.resume();
        res.on("end", resolve);
        res.on("error", resolve);
        res.on("close", resolve);
      });
      req.on("error", resolve);
      req.end("{}");
    });
    assert.ok(await waitFor(() => logs.some(line => /-> upstream (aborted|response error|closed before end)/.test(line))),
      "the proxy logs the upstream reset: " + JSON.stringify(logs));
    assert.ok(logs.some(line => line.endsWith("-> 200")), "the response headers are logged");
    assert.ok(!logs.some(line => line.endsWith("-> upstream ended")),
      "a reset stream is not logged as a normal end: " + JSON.stringify(logs));
    assert.ok(!logs.some(line => line.endsWith("-> client disconnected")),
      "the browser did not disconnect first: " + JSON.stringify(logs));
  } finally {
    await close(proxy);
    await close(upstream);
  }
});
