const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

// Never include a credential value in assertion failure output.
function assertCredential(actual, expected, message = "credential mismatch (values withheld)") {
  assert.ok(actual === expected, message);
}

const bundle = fs.readFileSync(path.join(__dirname, "..", "assets", "bundle-13.js"), "utf8");
const STORE = "paperuss.ai.settings.v1";
const SESSION = "paperuss.ai.sessionKeys.v1";

function between(start, end) {
  const a = bundle.indexOf(start);
  const b = bundle.indexOf(end, a + start.length);
  assert.ok(a >= 0 && b > a, `could not find provider code: ${start}`);
  return bundle.slice(a, b);
}

const providerCode = [
  between("  // Public provider presets", "  const ACTIONS={"),
  between("  function loadSessionTokens(){", "  function notify("),
  between("  function extractProviderText(data){", "  function demoResponse("),
  between("  /* Only the chosen provider", "  const nextPaint="),
  `globalThis.providerTest = {
    presets: PROVIDER_PRESETS, bundled: BUNDLED_PROVIDER_KEYS, state, saveSettings, saveSessionTokens, callProvider,
    legacyEndpoint: () => legacyAiEndpointReset
  };`,
].join("\n");

function storage(initial = {}) {
  const map = new Map(Object.entries(initial));
  return {
    getItem: key => map.has(key) ? map.get(key) : null,
    setItem: (key, value) => map.set(key, String(value)),
    removeItem: key => map.delete(key),
  };
}

function harness({ saved, session, fetch: handleFetch } = {}) {
  const localStorage = storage(saved === undefined ? {} : { [STORE]: typeof saved === "string" ? saved : JSON.stringify(saved) });
  const sessionStorage = storage(session === undefined ? {} : { [SESSION]: JSON.stringify(session) });
  const calls = [], notifications = [], demoCalls = [];
  const context = {
    STORE, localStorage, sessionStorage, URL, TextDecoder, AbortController, DOMException,
    console: { warn() {}, log() {}, error() {} },
    fetch: async (url, options) => {
      calls.push({ url: String(url), options, body: JSON.parse(options.body) });
      if (!handleFetch) return jsonResponse("Connected");
      return handleFetch(url, options, calls.length);
    },
    actionSystem: () => "Test system instructions",
    callBuiltin: async () => "On device",
    demoResponse: (...args) => {
      demoCalls.push(args);
      return "Demo mode — no AI model was called.";
    },
    butterflaiAbortError: () => new DOMException("Stopped", "AbortError"),
    notify: message => notifications.push(message),
    updateStatus() {}, ensureSettingsSection() {},
  };
  vm.createContext(context);
  vm.runInContext(providerCode, context);
  return { ...context.providerTest, calls, notifications, demoCalls, localStorage, sessionStorage };
}

function jsonResponse(text, init = {}) {
  return new Response(JSON.stringify({ choices: [{ message: { content: text } }] }), {
    status: init.status || 200,
    headers: { "content-type": "application/json" },
  });
}

function eventResponse(events, { split = [13, 29], failAfter = false } = {}) {
  const bytes = new TextEncoder().encode(events);
  const chunks = [];
  let start = 0;
  for (const end of split) { chunks.push(bytes.slice(start, end)); start = end; }
  chunks.push(bytes.slice(start));
  let i = 0;
  const body = new ReadableStream({
    pull(controller) {
      if (i < chunks.length) controller.enqueue(chunks[i++]);
      else if (failAfter) controller.error(new Error("stream interrupted"));
      else controller.close();
    },
  });
  return new Response(body, { headers: { "content-type": "text/event-stream" } });
}

function request(h, provider, token = "", extras = {}) {
  const preset = h.presets[provider];
  return h.callProvider({
    actionId: "ask", prompt: "Hello", context: { leafText: "example" }, mode: "text",
    requestSettings: { ...h.state.settings, ...preset, provider, ...extras },
    requestToken: token,
  });
}

test("Demo forwards the briefing prompt and context without calling a provider", async () => {
  const h = harness();
  const context = { leafText: "today's plan" };
  const answer = await h.callProvider({
    actionId: "ask", prompt: "/briefing", context, mode: "text",
    requestSettings: { ...h.state.settings, ...h.presets.demo, provider: "demo", allowFreeFallback: true },
  });
  assert.equal(answer.activeProvider.provider, "demo");
  assert.equal(h.calls.length, 0);
  assert.equal(h.demoCalls.length, 1);
  assert.deepEqual(h.demoCalls[0], ["ask", context, "/briefing"]);
});

test("new providers use their documented endpoints, models and scoped keys", async () => {
  for (const id of ["ovhcloud", "requesty", "cohere", "groq", "openrouter"]) {
    const h = harness();
    const answer = await request(h, id, `${id}-key`);
    assert.equal(answer.text, "Connected");
    assert.equal(answer.activeProvider.provider, id);
    assert.equal(h.calls.length, 1);
    assert.equal(h.calls[0].url, h.presets[id].endpoint);
    assert.equal(h.calls[0].body.model, h.presets[id].model);
    assertCredential(h.calls[0].options.headers.Authorization, id === "ovhcloud" ? undefined : `Bearer ${id}-key`);
    assert.equal(h.calls[0].body.messages[0].role, id === "cohere" ? "developer" : "system");
    assert.equal("store" in h.calls[0].body, false);
  }
});

test("required keys are validated and local or anonymous access stays keyless", async () => {
  for (const id of ["requesty", "cohere"]) {
    const h = harness();
    await assert.rejects(request(h, id, "", { endpoint: "https://custom.example/v1/chat/completions" }), /API key/);
    assert.equal(h.calls.length, 0, `${id}'s included key is not available to custom endpoints`);
  }
  const local = harness();
  assert.equal(local.presets.compatible.endpoint, "", "the preview must not silently target a loopback service");
  await request(local, "compatible", "", { endpoint: "https://local-gateway.example/v1/chat/completions" });
  assertCredential(local.calls[0].options.headers.Authorization, undefined);
  const ovh = harness();
  await request(ovh, "ovhcloud", "an-unrelated-key");
  assertCredential(ovh.calls[0].options.headers.Authorization, undefined);
});

test("honors editable endpoints and models rather than switching providers", async () => {
  const h = harness();
  await request(h, "requesty", "requesty-key", {
    endpoint: "https://example.test/custom/chat/completions?region=eu", model: "user-selected-model",
  });
  assert.equal(h.calls[0].url, "https://example.test/custom/chat/completions?region=eu");
  assert.equal(h.calls[0].body.model, "user-selected-model");
  assertCredential(h.calls[0].options.headers.Authorization, "Bearer requesty-key");
  assert.equal(h.calls.length, 1);
});

test("the selected provider is the only route by default, including on errors", async () => {
  const h = harness({ fetch: async () => new Response("rate limited", { status: 429 }) });
  await assert.rejects(request(h, "requesty", "requesty-key"), /429/);
  assert.equal(h.calls.length, 1);
  assert.equal(h.calls[0].url, h.presets.requesty.endpoint);
  const broken = harness({ fetch: async () => { throw new TypeError("Failed to fetch"); } });
  await assert.rejects(request(broken, "cohere", "cohere-key"), /network.*CORS/i);
  assert.equal(broken.calls.length, 1);
});

test("provider error messages redact the active key", async () => {
  const h = harness({ fetch: async () => new Response("Unauthorized for requesty-secret", { status: 401 }) });
  await assert.rejects(request(h, "requesty", "requesty-secret"), error => {
    assert.match(error.message, /401/);
    assert.match(error.message, /\[redacted\]/);
    assert.doesNotMatch(error.message, /requesty-secret/);
    return true;
  });
});

test("opted-in fallback sends only a keyless request to the fixed free OVH endpoint", async () => {
  const h = harness({ fetch: async (_url, _opts, n) => n === 1 ? new Response("rate limit", { status: 429 }) : jsonResponse("Fallback answer") });
  const answer = await request(h, "requesty", "requesty-key", { allowFreeFallback: true });
  assert.equal(answer.activeProvider.provider, "ovhcloud");
  assert.equal(answer.text, "Fallback answer");
  assert.equal(h.calls.length, 2);
  assertCredential(h.calls[0].options.headers.Authorization, "Bearer requesty-key");
  assert.equal(h.calls[1].url, h.presets.ovhcloud.endpoint);
  assert.equal(h.calls[1].body.model, h.presets.ovhcloud.model);
  assertCredential(h.calls[1].options.headers.Authorization, undefined);
  assert.match(h.notifications[0], /OVHcloud anonymous fallback/);
});

test("connection tests and current or historical images never use the optional fallback", async () => {
  const fail = async () => new Response("error", { status: 401 });
  for (const args of [{ testMode: true }, { image: "data:image/png;base64,AA" }, { historyMessages: [{ role: "user", text: "previous", image: "data:image/png;base64,AA" }] }]) {
    const h = harness({ fetch: fail });
    await assert.rejects(h.callProvider({
      actionId: "ask", prompt: "Hello", context: {}, mode: "text", requestToken: "key", ...args,
      requestSettings: { ...h.state.settings, ...h.presets.requesty, provider: "requesty", allowFreeFallback: true },
    }), /401/);
    assert.equal(h.calls.length, 1);
  }
});

test("demo and off are explicit; neither silently substitutes for a failed provider", async () => {
  const h = harness();
  assert.match((await request(h, "demo")).text, /no AI model was called/);
  await assert.rejects(request(h, "none", "", { allowFreeFallback: true }), /ButterflAI is off/);
  assert.equal(h.calls.length, 0);
});

test("streaming handles split UTF-8 and a final SSE event without a newline", async () => {
  const wire = 'data: {"choices":[{"delta":{"content":"Hi "}}]}\n\ndata: {"choices":[{"delta":{"content":"🌼"}}]}';
  const bytes = new TextEncoder().encode(wire);
  const flower = bytes.indexOf(0xf0);
  const h = harness({ fetch: async () => eventResponse(wire, { split: [flower + 1, flower + 3] }) });
  const seen = [];
  const result = await h.callProvider({
    actionId: "ask", prompt: "Hi", context: {}, mode: "text", onStream: x => seen.push(x),
    requestSettings: { ...h.state.settings, ...h.presets.ovhcloud, provider: "ovhcloud" },
    requestToken: "",
  });
  assert.deepEqual(seen, ["Hi ", "Hi 🌼"]);
  assert.equal(result.text, "Hi 🌼");
  assert.equal(h.calls[0].body.stream, true);
});

test("an interrupted stream or stream error never appends another provider's answer", async () => {
  const first = 'data: {"choices":[{"delta":{"content":"partial"}}]}\n\n';
  const h = harness({ fetch: async () => eventResponse(first, { failAfter: true }) });
  await assert.rejects(h.callProvider({
    actionId: "ask", prompt: "Hi", context: {}, mode: "text", onStream() {},
    requestSettings: { ...h.state.settings, ...h.presets.requesty, provider: "requesty", allowFreeFallback: true }, requestToken: "key",
  }), /interrupted/);
  assert.equal(h.calls.length, 1);
  const e = harness({ fetch: async () => eventResponse('data: {"error":{"message":"capacity exceeded"}}') });
  await assert.rejects(e.callProvider({
    actionId: "ask", prompt: "Hi", context: {}, mode: "text", onStream() {},
    requestSettings: { ...e.state.settings, ...e.presets.ovhcloud, provider: "ovhcloud" }, requestToken: "",
  }), /capacity exceeded/);
});

test("native Gemini honors the endpoint and model, streams, grounds, and keeps keys out of URLs", async () => {
  const source = { web: { uri: "https://example.com/source", title: "A source" } };
  const wire = `data: ${JSON.stringify({ candidates: [{ content: { parts: [{ text: "Grounded " }] } }] })}\n\n` +
    `data: ${JSON.stringify({ candidates: [{ content: { parts: [{ text: "answer" }] }, groundingMetadata: { groundingChunks: [source] } }] })}`;
  const h = harness({ fetch: async () => eventResponse(wire) });
  const parts = [];
  const answer = await h.callProvider({
    actionId: "ask", prompt: "Search", context: { test: true }, mode: "text", onStream: x => parts.push(x),
    requestSettings: { ...h.state.settings, provider: "gemini", endpoint: "https://generativelanguage.googleapis.com/v1beta/models/old:generateContent?experiment=1", model: "new-model" }, requestToken: "gemini-test-key",
  });
  const url = new URL(h.calls[0].url);
  assert.equal(url.pathname, "/v1beta/models/new-model:streamGenerateContent");
  assert.equal(url.searchParams.get("experiment"), "1");
  assert.equal(url.searchParams.get("alt"), "sse");
  assert.equal(url.searchParams.has("key"), false);
  assertCredential(h.calls[0].options.headers["x-goog-api-key"], "gemini-test-key");
  assert.equal(h.calls[0].body.tools[0].googleSearch.constructor, Object);
  assert.equal(answer.text, "Grounded answer");
  assert.equal(answer.sources[0].url, "https://example.com/source");
  assert.deepEqual(parts, ["Grounded ", "Grounded answer"]);
});

test("Gemini honors an explicitly configured OpenAI-compatible endpoint and JSON responses", async () => {
  const h = harness();
  await request(h, "gemini", "gemini-key", { endpoint: "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions", model: "gemini-custom" });
  assert.equal(h.calls[0].url, "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions");
  assertCredential(h.calls[0].options.headers.Authorization, "Bearer gemini-key");
  assert.equal(h.calls[0].body.model, "gemini-custom");
  const native = harness({ fetch: async () => new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: "JSON reply" }] } }] }), { headers: { "content-type": "application/json" } }) });
  const answer = await native.callProvider({
    actionId: "ask", prompt: "Hi", context: {}, mode: "text", onStream() {},
    requestSettings: { ...native.state.settings, ...native.presets.gemini, provider: "gemini" }, requestToken: "key",
  });
  assert.equal(answer.text, "JSON reply");
});

test("retry abort cancels the selected network request without fallback", async () => {
  const h = harness({ fetch: async (_url, opts) => new Promise((_resolve, reject) => {
    opts.signal.addEventListener("abort", () => reject(new DOMException("Stopped", "AbortError")), { once: true });
  }) });
  const controller = new AbortController();
  const pending = h.callProvider({
    actionId: "ask", prompt: "Hi", context: {}, mode: "text", retrySignal: controller.signal,
    requestSettings: { ...h.state.settings, ...h.presets.requesty, provider: "requesty", allowFreeFallback: true }, requestToken: "key",
  });
  controller.abort();
  await assert.rejects(pending, { name: "AbortError" });
  assert.equal(h.calls.length, 1);
  assert.equal(h.calls[0].options.signal.aborted, true);
});

test("legacy credentials are preserved and mismatched provider endpoints are reset", () => {
  const h = harness({ saved: {
    provider: "groq", endpoint: "https://openrouter.ai/api/v1/chat/completions", model: "openrouter/free",
    apiKey: "legacy-secret", includeNotes: false,
  } });
  assert.equal(h.legacyEndpoint(), true);
  assert.equal(h.state.settings.provider, "groq");
  assert.equal(h.state.settings.endpoint, h.presets.groq.endpoint);
  assert.equal(h.state.settings.model, h.presets.groq.model);
  assert.equal(h.state.settings.includeNotes, false);
  assert.ok(h.state.sessionToken !== "legacy-secret", "an ambiguous key must not be sent automatically");
  assertCredential(JSON.parse(h.localStorage.getItem(STORE)).apiKey, "legacy-secret");
  assert.equal(h.state.settings.legacyApiKeyProvider, undefined);
});

test("migration preserves custom endpoints/models and provider-scoped session keys", () => {
  const h = harness({
    saved: { provider: "requesty", endpoint: "https://custom.example/v1/chat/completions", model: "custom-model", apiKey: "old-secret" },
    session: { requesty: "requesty-secret", cohere: "cohere-secret", ovhcloud: "ignored-secret", unknown: "ignored-secret" },
  });
  assert.equal(h.state.settings.endpoint, "https://custom.example/v1/chat/completions");
  assert.equal(h.state.settings.model, "custom-model");
  assertCredential(h.state.sessionToken, "requesty-secret");
  assertCredential(h.state.sessionTokens.cohere, "cohere-secret");
  assertCredential(h.state.sessionTokens.ovhcloud, undefined);
  assertCredential(h.state.sessionTokens.unknown, undefined);
  h.saveSessionTokens(h.state.sessionTokens);
  h.saveSettings({ ...h.state.settings });
  const persisted = h.localStorage.getItem(STORE);
  assert.match(persisted, /old-secret/);
  assert.doesNotMatch(persisted, /requesty-secret|cohere-secret/);
  assert.ok(h.sessionStorage.getItem(SESSION).includes("requesty-secret"), "personal session key missing (value withheld)");
});

test("legacy Gemini defaults migrate to native while retaining a user model", () => {
  const h = harness({ saved: { provider: "gemini", endpoint: "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions", model: "gemini-user-model" } });
  assert.equal(h.state.settings.endpoint, h.presets.gemini.endpoint);
  assert.equal(h.state.settings.model, "gemini-user-model");
  const newer = harness({ saved: { provider: "gemini", endpoint: "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions", model: "custom", providerConfigs: {} } });
  assert.equal(newer.state.settings.endpoint, "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions");
});

test("restored bundled keys work only with their own official HTTPS provider hosts", async () => {
  for (const id of ["groq", "openrouter", "gemini", "requesty", "cohere"]) {
    const h = harness({ fetch: async () => id === "gemini"
      ? new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: "Connected" }] } }] }), { headers: { "content-type": "application/json" } })
      : jsonResponse("Connected") });
    const result = await request(h, id);
    assert.equal(result.text, "Connected");
    const sent = id === "gemini" ? h.calls[0].options.headers["x-goog-api-key"] : h.calls[0].options.headers.Authorization;
    const expected = id === "gemini" ? h.bundled[id] : `Bearer ${h.bundled[id]}`;
    // Do not print any actual key on assertion failure.
    assert.ok(sent === expected && expected.length > 20, `${id} did not receive its bundled key`);
    const host = new URL(h.presets[id].endpoint).hostname;
    await request(h, id, "", { endpoint: h.presets[id].endpoint.replace(host, `${host}:443`) });
    const sentOnDefaultPort = id === "gemini" ? h.calls[1].options.headers["x-goog-api-key"] : h.calls[1].options.headers.Authorization;
    assert.ok(sentOnDefaultPort === expected, `${id} should accept the default HTTPS port`);
    const blocked = harness();
    await assert.rejects(request(blocked, id, "", { endpoint: "https://other.example/v1/chat/completions" }), /API key/);
    await assert.rejects(request(blocked, id, "", { endpoint: `https://${host}.attacker.invalid/v1/chat/completions` }), /API key/);
    await assert.rejects(request(blocked, id, "", { endpoint: h.presets[id].endpoint.replace("https://", "http://") }), /API key/);
    await assert.rejects(request(blocked, id, "", { endpoint: h.presets[id].endpoint.replace(host, `${host}:8443`) }), /API key/);
    if (id === "requesty" || id === "cohere") {
      const other = id === "requesty" ? "cohere" : "requesty";
      await assert.rejects(request(blocked, id, "", { endpoint: h.presets[other].endpoint }), /API key/);
    }
    assert.equal(blocked.calls.length, 0);
  }
});

test("errors redact included Requesty and Cohere keys if a provider reflects them", async () => {
  for (const id of ["requesty", "cohere"]) {
    const h = harness({ fetch: async (_url, options) => new Response(`Unauthorized: ${options.headers.Authorization}`, { status: 401 }) });
    await assert.rejects(request(h, id), error => {
      assert.ok(error.message.includes("[redacted]"), "a reflected key should be redacted");
      assert.ok(!error.message.includes(h.bundled[id]), "the included key must not appear in an error");
      return true;
    });
  }
});

test("personal keys override bundled keys and remain scoped to the selected provider", async () => {
  const h = harness();
  h.state.sessionTokens.groq = "personal-groq-key";
  await h.callProvider({ actionId: "ask", prompt: "Hello", context: {}, mode: "text" });
  assertCredential(h.calls[0].options.headers.Authorization, "Bearer personal-groq-key");
  const requestySettings = { ...h.state.settings, ...h.presets.requesty, provider: "requesty" };
  await h.callProvider({ actionId: "ask", prompt: "Hello", context: {}, mode: "text", requestSettings: requestySettings });
  assert.ok(h.calls[1].options.headers.Authorization === `Bearer ${h.bundled.requesty}`,
    "Requesty must use only its own bundled key, not Groq's personal key");
  h.state.sessionTokens.requesty = "personal-requesty-key";
  await h.callProvider({ actionId: "ask", prompt: "Hello", context: {}, mode: "text", requestSettings: requestySettings });
  assertCredential(h.calls[2].options.headers.Authorization, "Bearer personal-requesty-key");
  const cohereSettings = { ...h.state.settings, ...h.presets.cohere, provider: "cohere" };
  await h.callProvider({ actionId: "ask", prompt: "Hello", context: {}, mode: "text", requestSettings: cohereSettings });
  assert.ok(h.calls[3].options.headers.Authorization === `Bearer ${h.bundled.cohere}`,
    "Cohere must use only its own bundled key, not another provider's personal key");
  h.state.sessionTokens.cohere = "personal-cohere-key";
  await h.callProvider({ actionId: "ask", prompt: "Hello", context: {}, mode: "text", requestSettings: cohereSettings });
  assertCredential(h.calls[4].options.headers.Authorization, "Bearer personal-cohere-key");
});

test("an unambiguous older key remains available for its provider", () => {
  const h = harness({ saved: { provider: "groq", endpoint: "https://api.groq.com/openai/v1/chat/completions", model: "test", apiKey: "legacy-secret" } });
  assert.equal(h.state.settings.legacyApiKeyProvider, "groq");
  assertCredential(h.state.sessionToken, "legacy-secret");
  assertCredential(JSON.parse(h.localStorage.getItem(STORE)).apiKey, "legacy-secret");
});

test("legacy key ownership remains stable across provider changes", async () => {
  const oldKey = "sk-or-v1-" + "z".repeat(40);
  const h = harness({ saved: { provider: "groq", endpoint: "https://api.groq.com/openai/v1/chat/completions", model: "test", apiKey: oldKey } });
  assert.equal(h.state.settings.legacyApiKeyProvider, "openrouter");
  assert.ok(h.state.sessionTokens.openrouter === oldKey);
  assert.ok(h.state.sessionToken !== oldKey, "the OpenRouter key must not be routed to Groq");
  h.saveSettings({ ...h.state.settings, provider: "requesty", ...h.presets.requesty });
  const reopened = harness({ saved: JSON.parse(h.localStorage.getItem(STORE)) });
  assert.equal(reopened.state.settings.legacyApiKeyProvider, "openrouter");
  assert.ok(reopened.state.sessionTokens.openrouter === oldKey);
  assertCredential(reopened.state.sessionTokens.requesty, undefined);
  await reopened.callProvider({ actionId: "ask", prompt: "Hello", context: {}, mode: "text" });
  assert.equal(reopened.calls.length, 1);
  assert.ok(reopened.calls[0].options.headers.Authorization === `Bearer ${reopened.bundled.requesty}`,
    "Requesty must use its bundled key rather than the old OpenRouter key");
  assert.ok(!reopened.localStorage.getItem(STORE).includes(reopened.bundled.requesty),
    "the public default is not copied into user settings");
});
