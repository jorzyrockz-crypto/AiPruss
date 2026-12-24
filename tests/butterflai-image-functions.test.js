const assert = require("node:assert/strict");
const fs = require("node:fs");
const http = require("node:http");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");
const { createServer, extractCloudflareToken } = require("../scripts/serve-local.js");

// The image generation functions used to live inside the panel's click
// handler, so the first `/image` command failed before any click in the
// panel. They must be defined at script setup, outside ensureDrawer(), so
// they are ready before the drawer is created, before the click listener,
// and before any click in the panel.

const bundle = fs.readFileSync(path.join(__dirname, "..", "assets", "bundle-13.js"), "utf8").replace(/\r/g, "");

const BLOCK_START = "// ── ButterflAI image generation and card helpers";
const BLOCK_END = "function butterflaiAbortError() {";
const ENSURE_DRAWER = "function ensureDrawer(){";
const CLICK_LISTENER = 'd.addEventListener("click",e=>{';

const EXPORTS = [
  "paperussGenerateAiImage",
  "renderFinalizedImageCard",
  "requestAIImageGeneration",
];

function imageBlock() {
  const start = bundle.indexOf(BLOCK_START);
  assert.ok(start > 0, "the image generator block must exist");

  const end = bundle.indexOf(BLOCK_END, start);
  assert.ok(end > start, "the image generator block must end before butterflaiAbortError");

  const drawerAt = bundle.indexOf(ENSURE_DRAWER);
  assert.ok(drawerAt > 0, "ensureDrawer must exist");
  assert.ok(end < drawerAt, "the image block must sit before ensureDrawer so it is ready at script load");

  const clickAt = bundle.indexOf(CLICK_LISTENER, drawerAt);
  assert.ok(clickAt > drawerAt, "the panel click listener must sit inside ensureDrawer");
  return { start, end, drawerAt, clickAt, block: bundle.slice(start, end) };
}

function loadImageBlock(extra = {}) {
  const { block } = imageBlock();
  const context = {
    window: {},
    setInterval: () => 1,
    ...extra,
  };
  vm.createContext(context);
  vm.runInContext(block, context);
  return context;
}

test("image functions are defined before ensureDrawer and the panel click listener", () => {
  const { start, clickAt } = imageBlock();

  for (const name of EXPORTS) {
    const declaration = bundle.indexOf(`function ${name}(`, start);
    assert.ok(declaration > 0 && declaration < clickAt, `${name} must be declared before the click listener`);

    const exported = bundle.indexOf(`window.${name} = ${name};`, start);
    assert.ok(exported > declaration && exported < clickAt, `${name} must be assigned to window before the click listener`);
  }
});

test("image functions are ready at script setup, with no drawer creation and no click", () => {
  const { block } = imageBlock();
  const context = loadImageBlock();

  for (const name of EXPORTS) {
    assert.equal(typeof context.window[name], "function", `window.${name} must be ready at script setup`);
  }
  assert.doesNotMatch(block, /d\.addEventListener\("click"/, "the setup block must not contain the click listener");
  assert.doesNotMatch(block, /function ensureDrawer\(/, "the setup block must not contain ensureDrawer");
});

test("image prompts are simplified before they reach Gemini", async () => {
  const requests = [];
  const context = loadImageBlock({
    localStorage: { getItem: (key) => (key === "paperuss_ai_apikey" ? "AIzaSyTEST" : null) },
    fetch: async (url, init) => {
      requests.push({ url, body: JSON.parse(init.body) });
      return {
        ok: true,
        json: async () => ({
          candidates: [{ content: { parts: [{ inlineData: { data: "AAAA", mimeType: "image/png" } }] } }],
        }),
      };
    },
  });

  assert.equal(context.simplifyImagePrompt("   "), "a simple illustration");
  assert.equal(context.simplifyImagePrompt(":::image{\"prompt\":\"x\"}:::"), "a simple illustration");
  assert.equal(context.simplifyImagePrompt("/image **Create an image of** a cat\n\non a mat"), "a cat on a mat");

  const description = "a red circle on white, with a soft shadow and a warm sunset behind it";
  const detail = "and many tiny stars in the sky ";
  const longPrompt = "/image **Create an image of** " + description + ", " + detail.repeat(15) + "end of description";
  const expectedPrompt = description + ", " + detail.repeat(15) + "end of description";
  assert.ok(expectedPrompt.length > 300, "the fixture must be longer than the old cap");

  const result = await context.paperussGenerateAiImage(longPrompt, { width: 1024, height: 1024 });

  assert.equal(result, "data:image/png;base64,AAAA");
  assert.equal(requests.length, 1);
  assert.match(requests[0].url, /gemini-3\.1-flash-image:generateContent$/);
  assert.equal(requests[0].body.generationConfig.responseModalities[0], "IMAGE");

  const geminiPrompt = requests[0].body.contents[0].parts[0].text;
  assert.equal(geminiPrompt, expectedPrompt, "cleanup must keep the full description");
  assert.doesNotMatch(geminiPrompt, /:::|`|\*\*|\/image/i, "prompt markup and commands must be removed");
});

test("Cloudflare Workers AI is used for image generation when configured", async () => {
  const requests = [];
  const context = loadImageBlock({
    state: {
      settings: { provider: "gemini", cloudflareAccountId: "acct-123" },
      sessionTokens: { cloudflare: "cf-secret" },
      messages: [],
    },
    localStorage: { getItem: () => "AIzaSyTEST" },
    location: { protocol: "http:", hostname: "127.0.0.1" },
    fetch: async (url, init) => {
      requests.push({ url, init, body: JSON.parse(init.body) });
      return {
        ok: true,
        headers: { get: (name) => (name.toLowerCase() === "content-type" ? "application/json" : null) },
        json: async () => ({ success: true, result: { image: "BBBB" } }),
      };
    },
  });

  const result = await context.generateImageResult("Create an image of a **red circle** on white", { width: 1024, height: 1024 });

  assert.equal(result.url, "data:image/jpeg;base64,BBBB");
  assert.equal(result.provider, "cloudflare");
  assert.equal(requests.length, 1);
  assert.equal(requests[0].url, "/cloudflare-api/accounts/acct-123/ai/run/@cf/black-forest-labs/flux-1-schnell");
  assert.equal(requests[0].init.headers.Authorization, "Bearer cf-secret");
  assert.equal(requests[0].body.prompt, "a red circle on white");
  assert.equal(requests[0].body.steps, 4);
  assert.match(context.butterflaiImageProviderTag("cloudflare"), /provider-cloudflare/);
  assert.match(context.butterflaiImageProviderTag("cloudflare"), />Cloudflare</);
});

test("the local server proxies Cloudflare Workers AI requests and tokens", async () => {
  assert.equal(
    extractCloudflareToken('window.PAPERUSS_DEV_PROVIDER_KEYS = { freeai: "x", cloudflare: "cf-local", cloudflareAccount: "acct" };'),
    "cf-local"
  );

  const seen = [];
  const upstream = http.createServer((req, res) => {
    let body = "";
    req.on("data", chunk => { body += chunk; });
    req.on("end", () => {
      seen.push({ url: req.url, method: req.method, auth: req.headers.authorization || "", body });
      res.writeHead(200, { "content-type": "application/json" });
      res.end('{"success":true,"result":{"image":"BBBB"}}');
    });
  });
  await new Promise(resolve => upstream.listen(0, "127.0.0.1", resolve));
  const upstreamPort = upstream.address().port;
  const server = createServer({
    cloudflareUpstream: `http://127.0.0.1:${upstreamPort}/client/v4/`,
    cloudflareToken: "server-cf-token",
  });
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  const port = server.address().port;

  const post = (headers, payload) => new Promise((resolve, reject) => {
    const req = http.request({
      host: "127.0.0.1",
      port,
      path: "/cloudflare-api/accounts/acct-123/ai/run/@cf/black-forest-labs/flux-1-schnell",
      method: "POST",
      headers: { "Content-Type": "application/json", ...headers },
    }, res => {
      let text = "";
      res.on("data", chunk => { text += chunk; });
      res.on("end", () => resolve({ status: res.statusCode, text }));
    });
    req.on("error", reject);
    req.end(payload);
  });

  try {
    const first = await post({}, '{"prompt":"a cat","steps":4}');
    assert.equal(first.status, 200);
    assert.equal(seen[0].url, "/client/v4/accounts/acct-123/ai/run/@cf/black-forest-labs/flux-1-schnell");
    assert.equal(seen[0].method, "POST");
    assert.equal(seen[0].auth, "Bearer server-cf-token");
    assert.equal(seen[0].body, '{"prompt":"a cat","steps":4}');

    const second = await post({ Authorization: "Bearer page-cf-token" }, "{}");
    assert.equal(second.status, 200);
    assert.equal(seen[1].auth, "Bearer page-cf-token", "a token from the page wins over the server token");
  } finally {
    await new Promise(resolve => server.close(resolve));
    await new Promise(resolve => upstream.close(resolve));
  }
});
