const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");
const { shellAssets, shellRevision } = require("../scripts/update-pwa-cache.js");

const root = path.resolve(__dirname, "..");
const read = name => fs.readFileSync(path.join(root, name));
const workerSource = read("paperuss-sw.js").toString("utf8");
const html = read("PapeRuss-v60.1.0-tablet-edition.html").toString("utf8");
const manifest = JSON.parse(read("manifest.webmanifest"));
const shell = shellAssets(workerSource);

function pngSize(file) {
  const png = read(file);
  assert.deepEqual(png.subarray(0, 8), Buffer.from("89504e470d0a1a0a", "hex"));
  assert.equal(png.toString("ascii", 12, 16), "IHDR");
  return { width: png.readUInt32BE(16), height: png.readUInt32BE(20), colorType: png[25] };
}

function mime(url) {
  const name = new URL(url).pathname;
  if (name.endsWith(".html")) return "text/html; charset=utf-8";
  if (name.endsWith(".js")) return "text/javascript";
  if (name.endsWith(".css")) return "text/css";
  if (name.endsWith(".webmanifest")) return "application/manifest+json";
  if (name.endsWith(".png")) return "image/png";
  if (name.endsWith(".webp")) return "image/webp";
  throw Error(`No mock MIME type for ${url}`);
}

function harness({ base = "https://example.test/app/", fail = null } = {}) {
  const handlers = {}, stores = new Map(), network = [];
  let claimed = 0, skipWaiting = 0;
  const scope = new URL(manifest.scope, base).href;
  const caches = {
    async keys() { return [...stores.keys()]; },
    async open(name) {
      if (!stores.has(name)) stores.set(name, new Map());
      const entries = stores.get(name);
      return {
        async match(key) { const value = entries.get(typeof key === "string" ? key : key.url); return value?.clone(); },
        async put(key, value) { entries.set(typeof key === "string" ? key : key.url, value.clone()); },
      };
    },
    async delete(name) { return stores.delete(name); },
  };
  const self = {
    location: { href: new URL("paperuss-sw.js", base).href },
    registration: { scope },
    clients: { async claim() { claimed++; } },
    async skipWaiting() { skipWaiting++; },
    addEventListener(name, callback) { handlers[name] = callback; },
  };
  async function fetch(request) {
    network.push(request);
    const overrides = fail?.(request) || {};
    const headers = { "content-type": overrides.type || mime(request.url), ...overrides.headers };
    const response = new Response("shell:" + request.url, { status: overrides.status || 200, headers });
    Object.defineProperty(response, "type", { value: overrides.responseType || "basic" });
    return response;
  }
  const context = vm.createContext({ self, caches, fetch, URL, Request, Response, console });
  vm.runInContext(workerSource, context);
  const cacheName = vm.runInContext("CACHE_NAME", context);
  const cachePrefix = vm.runInContext("CACHE_PREFIX", context);
  return {
    handlers, stores, network, cacheName, cachePrefix, scope,
    get claimed() { return claimed; },
    get skipped() { return skipWaiting; },
    async dispatch(name, event = {}) {
      let promise;
      handlers[name]({ waitUntil(value) { promise = value; }, ...event });
      assert.ok(promise, `${name} must extend its lifetime`);
      return promise;
    },
    async request(request) {
      let response;
      handlers.fetch({ request, respondWith(value) { response = value; } });
      return response ? await response : null;
    },
  };
}

test("manifest and actual icons are installable at root or a subdirectory", () => {
  assert.equal(manifest.display, "standalone");
  assert.equal(manifest.start_url, "./PapeRuss-v60.1.0-tablet-edition.html");
  assert.equal(manifest.scope, manifest.start_url);
  assert.equal(manifest.id, manifest.start_url);
  assert.match(html, /<link rel="manifest" href="manifest\.webmanifest">/);
  assert.match(html, /<meta name="apple-mobile-web-app-title" content="AiPruss">/);
  assert.match(html, /<link rel="apple-touch-icon" sizes="180x180" href="assets\/icons\/paperuss-apple-touch\.png">/);
  const theme = html.match(/<meta name="theme-color"[^>]*content="([^"]+)"/);
  assert.equal(manifest.theme_color, theme[1]);
  assert.deepEqual(pngSize("assets/icons/paperuss-apple-touch.png").width, 180);
  assert.equal(pngSize("assets/icons/paperuss-apple-touch.png").height, 180);
  for (const icon of manifest.icons) {
    const { width, height, colorType } = pngSize(icon.src.slice(2));
    assert.equal(`${width}x${height}`, icon.sizes);
    assert.equal(icon.type, "image/png");
    if (icon.purpose === "maskable") assert.equal(colorType, 2, "maskable icon has an opaque background");
    assert.ok(shell.includes(icon.src));
  }
  assert.ok(manifest.icons.some(icon => icon.sizes === "192x192" && icon.purpose === "any"));
  assert.ok(manifest.icons.some(icon => icon.sizes === "512x512" && icon.purpose === "any"));
  assert.ok(manifest.icons.some(icon => icon.sizes === "512x512" && icon.purpose === "maskable"));
  for (const base of ["https://example.test/", "https://example.test/nested/app/"]) {
    const start = new URL(manifest.start_url, base);
    const scope = new URL(manifest.scope, base);
    assert.equal(start.href, scope.href);
    assert.equal(start.href, new URL("PapeRuss-v60.1.0-tablet-edition.html", base).href);
    assert.equal(new URL(manifest.id, base).href, start.href);
  }
});

test("the exact local shell matches HTML references and its content-derived revision", () => {
  for (const asset of shell) {
    assert.match(asset, /^\.\//);
    const url = new URL(asset, "https://example.test/");
    assert.equal(url.origin, "https://example.test");
    assert.ok(fs.statSync(path.join(root, decodeURIComponent(url.pathname))).isFile(), asset);
  }
  const htmlRefs = [...html.matchAll(/<(?:script|link)\b[^>]*(?:src|href)="(assets\/[^"]+|manifest\.webmanifest)"/gi)]
    .map(match => "./" + match[1]);
  for (const ref of htmlRefs) assert.ok(shell.includes(ref), `Missing HTML asset in shell: ${ref}`);
  assert.ok(shell.includes("./PapeRuss-v60.1.0-tablet-edition.html"));
  assert.ok(shell.includes("./assets/icons/paperuss-apple-touch.png"));
  assert.equal(workerSource.match(/const SHELL_REVISION = "([^"]+)";/)[1], shellRevision(workerSource),
    "Run node scripts/update-pwa-cache.js after changing the shell");
});

test("install precaches only the public allowlist and does not force an update", async () => {
  const h = harness({ base: "https://example.test/nested/app/" });
  h.stores.set(h.cachePrefix + "old", new Map());
  await h.dispatch("install");
  assert.equal(h.skipped, 0);
  assert.ok(h.stores.has(h.cachePrefix + "old"), "old shell stays available until activation");
  const entries = h.stores.get(h.cacheName);
  assert.equal(entries.size, shell.length);
  assert.deepEqual([...entries.keys()].sort(), shell.map(asset => new URL(asset, "https://example.test/nested/app/").href).sort());
  assert.equal(h.network.length, shell.length);
  for (const request of h.network) {
    assert.equal(request.credentials, "omit");
    assert.equal(request.cache, "reload");
    assert.equal(request.redirect, "error");
  }
});

test("bad, private, missing or wrongly typed shell responses fail safely", async () => {
  for (const failure of [
    { status: 503 },
    { type: "text/html" },
    { headers: { "cache-control": "private, no-cache" } },
    { headers: { "cache-control": "public, no-store" } },
    { responseType: "opaque" },
  ]) {
    const h = harness({ fail: request => request.url.includes("bundle-10.js") ? failure : null });
    h.stores.set(h.cachePrefix + "old", new Map([["old", new Response("old")]]));
    await assert.rejects(h.dispatch("install"));
    assert.equal(h.stores.has(h.cacheName), false, "failed revision must not become a partial shell");
    assert.equal(h.stores.has(h.cachePrefix + "old"), true, "previous shell remains usable");
  }
});

test("activation cleans up only this exact scope and claims clients without forcing reload", async () => {
  const h = harness();
  const other = "paperuss-shell:" + encodeURIComponent("/another/" + manifest.start_url.slice(2)) + ":old";
  h.stores.set(h.cacheName, new Map());
  h.stores.set(h.cachePrefix + "old", new Map());
  h.stores.set(other, new Map());
  h.stores.set("unrelated-application-cache", new Map());
  await h.dispatch("activate");
  assert.equal(h.stores.has(h.cacheName), true);
  assert.equal(h.stores.has(h.cachePrefix + "old"), false);
  assert.equal(h.stores.has(other), true);
  assert.equal(h.stores.has("unrelated-application-cache"), true);
  assert.equal(h.claimed, 1);
  assert.equal(h.skipped, 0);
});

test("only exact public GET shell URLs are intercepted; no private or dynamic traffic is cached", async () => {
  const h = harness();
  await h.dispatch("install");
  const before = h.network.length;
  const entry = new URL(manifest.start_url, "https://example.test/app/").href;
  const shellBundle = shell.find(asset => /bundle-10\.js/.test(asset));
  assert.ok(shellBundle, "shell must include the versioned bundle");
  const shellBundleUrl = new URL(shellBundle, "https://example.test/app/").href;
  assert.ok(await h.request(new Request(entry)), "entry must be served from the shell");
  assert.equal(h.network.length, before);
  for (const request of [
    new Request(entry + "?private=1"),
    new Request("https://example.test/app/api/documents?token=private"),
    new Request(shellBundleUrl + "&private=1"),
    new Request(shellBundleUrl, { headers: { authorization: "Bearer secret" } }),
    new Request(shellBundleUrl, { headers: { range: "bytes=0-10" } }),
    new Request(entry, { method: "POST", body: "private" }),
    new Request("https://external.test/app/PapeRuss-v60.1.0-tablet-edition.html"),
  ]) assert.equal(await h.request(request), null, request.url);
  assert.equal(h.network.length, before, "unhandled requests are left to the browser");
  assert.equal(h.stores.get(h.cacheName).size, shell.length);
  h.stores.get(h.cacheName).delete(entry);
  assert.ok(await h.request(new Request(entry)), "an evicted shell entry may fall back to the network");
  assert.equal(h.stores.get(h.cacheName).has(entry), false, "network fallback does not dynamically cache responses");
});

test("a tab can opt in to applying the downloaded update; nobody else is skipped", async () => {
  const h = harness();
  await h.dispatch("install");
  assert.equal(h.skipped, 0, "install still never skips on its own");
  // unknown messages legitimately never extend lifetime, so they bypass the
  // dispatch assertion and call the handler directly
  let extended = false;
  h.handlers.message({ data: { type: "paperuss-something-else" }, waitUntil() { extended = true; } });
  h.handlers.message({ data: {}, waitUntil() { extended = true; } });
  h.handlers.message({ waitUntil() { extended = true; } });
  assert.equal(extended, false, "unknown or empty messages do nothing at all");
  assert.equal(h.skipped, 0);
  await h.dispatch("message", { data: { type: "PAPERUSS_APPLY_UPDATE" } });
  assert.equal(h.skipped, 1, "the explicit opt-in skips waiting");
  await h.dispatch("activate");
  assert.ok(h.claimed >= 1, "activation still claims clients");
});

test("the opt-in message contract matches between page and worker", () => {
  const sw = read("paperuss-sw.js").toString("utf8");
  const bundle = read("assets/bundle-10.js").toString("utf8");
  assert.ok(sw.includes('data.type === "PAPERUSS_APPLY_UPDATE"'), "the worker gates on the exact type");
  assert.ok(sw.includes("self.skipWaiting()"), "the worker skips on that gate only");
  assert.ok(bundle.includes('postMessage({ type: "PAPERUSS_APPLY_UPDATE" })'), "the page posts the same type");
  // the default guarantee is still documented where it lives
  assert.ok(sw.includes("Deliberately do not skipWaiting"), "the install-time comment survives");
});
