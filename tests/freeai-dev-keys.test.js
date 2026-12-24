const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

const root = path.join(__dirname, "..");
const read = name => fs.readFileSync(path.join(root, name), "utf8");

test("the local dev key file is ignored by git and only a keyless example is tracked", () => {
  const ignore = read(".gitignore").split(/\r?\n/);
  assert.ok(ignore.includes("assets/dev-keys.local.js"), ".gitignore must list the local key file");
  const example = read("assets/dev-keys.local.js.example");
  assert.match(example, /window\.PAPERUSS_DEV_PROVIDER_KEYS\s*=\s*\{[\s\S]*freeai:\s*""[\s\S]*\};/);
  assert.doesNotMatch(example, /freeai:\s*"[^"]+"/, "the example must not contain a token");
});

test("the dev key loader runs only on loopback or a local file", () => {
  const loader = read("assets/dev-keys-loader.js");
  assert.match(loader, /location\.protocol === "file:"/);
  assert.match(loader, /host === "localhost"/);
  assert.match(loader, /host === "127\.0\.0\.1"/);
  assert.match(loader, /if \(!local\) return;/);
  assert.ok(loader.includes('src="assets/dev-keys.local.js"'));
  assert.doesNotMatch(loader, /sk-|gsk_|AIza|freeai:\s*"/);
});

test("the entry HTML loads the loader before bundle-13 and the shell caches it", () => {
  const html = read("PapeRuss-v60.1.0-tablet-edition.html");
  const loaderAt = html.indexOf('<script src="assets/dev-keys-loader.js?v=');
  const bundleAt = html.indexOf('<script src="assets/bundle-13.js?v=');
  assert.ok(loaderAt > 0 && bundleAt > loaderAt, "loader must load before bundle-13");
  const token = /dev-keys-loader\.js\?v=(\d+)/.exec(html)[1];
  assert.equal(/bundle-13\.js\?v=(\d+)/.exec(html)[1], token, "asset tokens must match");
  const worker = read("paperuss-sw.js");
  assert.ok(worker.includes(`"./assets/dev-keys-loader.js?v=${token}"`), "service worker must cache the loader");
  assert.doesNotMatch(worker, /dev-keys\.local\.js/, "the local key file must never be precached");
});

test("the dev hook only feeds dev keys to the official HTTPS host lock", () => {
  const bundle = read("assets/bundle-13.js");
  assert.match(bundle, /window\.PAPERUSS_DEV_PROVIDER_KEYS/);
  assert.match(bundle, /BUNDLED_PROVIDER_KEYS\[settings\.provider\]\|\|devProviderKey\(settings\.provider\)/);
  const keysStart = bundle.indexOf("const BUNDLED_PROVIDER_KEYS={");
  const keysBlock = bundle.slice(keysStart, bundle.indexOf("};", keysStart));
  assert.doesNotMatch(keysBlock, /freeai/i, "no FreeAI token in public source");
  const hostsStart = bundle.indexOf("const BUNDLED_PROVIDER_HOSTS={");
  const hostsBlock = bundle.slice(hostsStart, bundle.indexOf("};", hostsStart));
  assert.match(hostsBlock, /freeai:"www\.freeai\.com"/);
  assert.match(bundle, /endpoint\.protocol==="https:"&&endpoint\.hostname===host&&!endpoint\.port\?key:""/);
});

test("docs explain the local development key and proxy", () => {
  const docs = read("docs/ai-providers.md");
  assert.match(docs, /## Local development keys/);
  assert.match(docs, /assets\/dev-keys\.local\.js\.example/);
  assert.match(docs, /listed in `\.gitignore`/);
  assert.match(docs, /node scripts\/serve-local\.js/);
  assert.match(docs, /www\.freeai\.com\/api\/v1/);
});

test("the local dev server proxies FreeAI to www.freeai.com and reads the local token", () => {
  const { extractFreeAiToken } = require("../scripts/serve-local.js");
  assert.equal(extractFreeAiToken('window.PAPERUSS_DEV_PROVIDER_KEYS = { freeai: "abc123" };'), "abc123");
  assert.equal(extractFreeAiToken("window.PAPERUSS_DEV_PROVIDER_KEYS = { freeai: '' };"), "");
  assert.equal(extractFreeAiToken("window.PAPERUSS_DEV_PROVIDER_KEYS = {};"), "");
  const serverCode = read("scripts/serve-local.js");
  assert.ok(serverCode.includes("https://www.freeai.com/api/"));
  assert.ok(serverCode.includes('FREEAI_PREFIX = "/freeai-api/"'));
  assert.ok(serverCode.includes("127.0.0.1"));
});

test("serve-local forwards /freeai-api to the upstream with a server-side token", async () => {
  const http = require("node:http");
  const { createServer } = require("../scripts/serve-local.js");
  const seen = [];
  const upstream = http.createServer((req, res) => {
    let body = "";
    req.on("data", chunk => { body += chunk; });
    req.on("end", () => {
      seen.push({ url: req.url, method: req.method, auth: req.headers.authorization || "", body });
      if (req.method === "GET") { res.writeHead(200, { "content-type": "application/json" }); res.end('{"data":[]}'); return; }
      if (req.headers.authorization !== "Bearer env-test-token") {
        res.writeHead(401, { "content-type": "application/json" });
        res.end('{"error":{"code":"unauthenticated"}}');
        return;
      }
      res.writeHead(200, { "content-type": "text/event-stream" });
      res.end('data: {"ok":true}\n\n');
    });
  });
  await new Promise(resolve => upstream.listen(0, "127.0.0.1", resolve));
  const upstreamPort = upstream.address().port;
  const server = createServer({ upstream: `http://127.0.0.1:${upstreamPort}/api/`, token: "env-test-token" });
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  const port = server.address().port;
  const post = (headers, payload) => new Promise((resolve, reject) => {
    const req = http.request({ host: "127.0.0.1", port, path: "/freeai-api/v1/chat/completions", method: "POST", headers: { "Content-Type": "application/json", ...headers } }, res => {
      let text = "";
      res.on("data", chunk => { text += chunk; });
      res.on("end", () => resolve({ status: res.statusCode, headers: res.headers, text }));
    });
    req.on("error", reject);
    req.end(payload);
  });
  try {
    const first = await post({}, '{"model":"auto/chat:free"}');
    assert.equal(first.status, 200);
    assert.equal(first.headers["content-type"], "text/event-stream");
    assert.equal(first.text, 'data: {"ok":true}\n\n');
    assert.equal(seen[0].url, "/api/v1/chat/completions");
    assert.equal(seen[0].auth, "Bearer env-test-token");
    assert.equal(seen[0].body, '{"model":"auto/chat:free"}');
    const second = await post({ Authorization: "Bearer pasted-token" }, "{}");
    assert.equal(second.status, 401);
    assert.equal(seen[1].auth, "Bearer pasted-token", "a token from the page wins over the server token");
  } finally {
    await new Promise(resolve => server.close(resolve));
    await new Promise(resolve => upstream.close(resolve));
  }
});
