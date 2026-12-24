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
  between("  const MEMORY_LEAF_TITLE =", "  function openMemoryLeaf() {"),
  between("  function aiMemoryPlainText", "  let lastCapturedFloatingRange = null;"),
  between("  // Public provider presets", "  const ACTIONS={"),
  between("  function loadSessionTokens(){", "  function notify("),
  between("  function extractProviderText(data){", "  function demoResponse("),
  between("  /* Each chosen provider", "  const nextPaint="),
  `globalThis.providerTest = {
    presets: PROVIDER_PRESETS, bundled: BUNDLED_PROVIDER_KEYS, models: PROVIDER_MODELS, ratings: MODEL_RATINGS,
    ratingFor: modelRating, ratingSummary: modelRatingSummary, ratingOptionLabel: modelRatingOptionLabel,
    state, saveSettings, saveSessionTokens, callProvider,
    getWorkspaceMemoryBank, setMemoryNote: globalThis.setMemoryNote,
    ensureMemoryLeaf, memoryLeafStarterContent, memoryLeafMatchesLegacyDefault,
    memoryLeafTitle: MEMORY_LEAF_TITLE, legacyMemoryText: MEMORY_LEAF_LEGACY_V1_CANONICAL,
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
  const calls = [], notifications = [], demoCalls = [], builtinCalls = [];
  let memoryNote = null;
  const notes = [];
  const context = {
    STORE, localStorage, sessionStorage, URL, TextDecoder, AbortController, DOMException, setTimeout, clearTimeout,
    window: {},
    getNotes: () => notes,
    setMemoryNote: value => { memoryNote = value; if(value&&!value.tags)value.tags=["ai-memory"]; notes.splice(0, notes.length, ...(value ? [value] : [])); },
    createNote: options => { const note = { ...options, id: "memory-test", leaves: [] }; notes.push(note); return note; },
    saveNote() {}, save() {}, schedulePrimaryPersist() {},
    ensureLeaves: note => note.leaves || [],
    syncActiveLeafProjection: note => { const leaf = note.leaves?.[0]; if (leaf?.documentModel) { note.documentModel = leaf.documentModel; note.content = leaf.documentModel.bodyHtml; } },
    console: { warn() {}, log() {}, error() {} },
    fetch: async (url, options) => {
      calls.push({ url: String(url), options, body: JSON.parse(options.body) });
      if (!handleFetch) return jsonResponse("Connected");
      return handleFetch(url, options, calls.length);
    },
    actionSystem: () => "Test system instructions",
    callBuiltin: async args => { builtinCalls.push(args); return "On device"; },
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
  return { ...context.providerTest, calls, notifications, demoCalls, builtinCalls, localStorage, sessionStorage };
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
    requestSettings: { ...h.state.settings, ...h.presets.demo, provider: "demo" },
  });
  assert.equal(answer.activeProvider.provider, "demo");
  assert.equal(h.calls.length, 0);
  assert.equal(h.demoCalls.length, 1);
  assert.deepEqual(h.demoCalls[0], ["ask", context, "/briefing"]);
});

test("new providers use their documented endpoints, models and scoped keys", async () => {
  for (const id of ["requesty", "cohere", "openrouter"]) {
    const h = harness();
    const answer = await request(h, id, `${id}-key`);
    assert.equal(answer.text, "Connected");
    assert.equal(answer.activeProvider.provider, id);
    assert.equal(h.calls.length, 1);
    assert.equal(h.calls[0].url, h.presets[id].endpoint);
    assert.equal(h.calls[0].body.model, h.presets[id].model);
    assertCredential(h.calls[0].options.headers.Authorization, `Bearer ${id}-key`);
    assert.equal(h.calls[0].body.messages[0].role, id === "cohere" ? "developer" : "system");
    assert.equal("store" in h.calls[0].body, false);
  }
});

test("required keys are validated and local access stays keyless", async () => {
  for (const id of ["requesty", "cohere"]) {
    const h = harness();
    await assert.rejects(request(h, id, "", { endpoint: "https://custom.example/v1/chat/completions" }), /API key/);
    assert.equal(h.calls.length, 0, `${id}'s included key is not available to custom endpoints`);
  }
  const local = harness();
  assert.equal(local.presets.compatible.endpoint, "", "the preview must not silently target a loopback service");
  await request(local, "compatible", "", { endpoint: "https://local-gateway.example/v1/chat/completions" });
  assertCredential(local.calls[0].options.headers.Authorization, undefined);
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

test("removed provider settings reset to the default provider", () => {
  for (const saved of [
    { provider: "ovhcloud", endpoint: "https://oai.endpoints.kepler.ai.cloud.ovh.net/v1/chat/completions", model: "Olala-v1.0-mini-7A1B", allowFreeFallback: true, fallbackProviders: ["ovhcloud"] },
    { provider: "groq", endpoint: "https://api.groq.com/openai/v1/chat/completions", model: "openai/gpt-oss-120b", fallbackProviders: ["groq"] },
  ]) {
    const h = harness({ saved });
    assert.equal("ovhcloud" in h.presets, false);
    assert.equal("groq" in h.presets, false);
    assert.equal(h.state.settings.provider, "requesty");
    assert.equal(h.state.settings.endpoint, h.presets.requesty.endpoint);
    assert.equal(h.state.settings.model, h.presets.requesty.model);
    assert.equal("allowFreeFallback" in h.state.settings, false);
    assert.deepEqual(Array.from(h.state.settings.fallbackProviders), []);
  }
});

test("connection tests and current or historical images never use a fallback provider", async () => {
  const fail = async () => new Response("error", { status: 401 });
  for (const args of [{ testMode: true }, { image: "data:image/png;base64,AA" }, { historyMessages: [{ role: "user", text: "previous", image: "data:image/png;base64,AA" }] }]) {
    const h = harness({ fetch: fail });
    await assert.rejects(h.callProvider({
      actionId: "ask", prompt: "Hello", context: {}, mode: "text", requestToken: "key", ...args,
      requestSettings: { ...h.state.settings, ...h.presets.requesty, provider: "requesty", fallbackProviders: ["freeai"] },
    }), /401/);
    assert.equal(h.calls.length, 1);
  }
});

test("demo and off are explicit; neither silently substitutes for a failed provider", async () => {
  const h = harness();
  assert.match((await request(h, "demo")).text, /no AI model was called/);
  await assert.rejects(request(h, "none", ""), /ButterflAI is off/);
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
    requestSettings: { ...h.state.settings, ...h.presets.requesty, provider: "requesty" },
    requestToken: "key",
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
    requestSettings: { ...h.state.settings, ...h.presets.requesty, provider: "requesty" }, requestToken: "key",
  }), /interrupted/);
  assert.equal(h.calls.length, 1);
  const e = harness({ fetch: async () => eventResponse('data: {"error":{"message":"capacity exceeded"}}') });
  await assert.rejects(e.callProvider({
    actionId: "ask", prompt: "Hi", context: {}, mode: "text", onStream() {},
    requestSettings: { ...e.state.settings, ...e.presets.requesty, provider: "requesty" }, requestToken: "key",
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

test("built-in model ratings cover preset models and appear in the picker", () => {
  const h = harness();
  for (const [id, preset] of Object.entries(h.presets)) {
    if (!preset.model || ["bridge", "builtin", "demo", "none"].includes(id)) continue;
    const rating = h.ratingFor(id, preset.model);
    assert.ok(rating, `${id} default model must have a rating`);
    assert.ok(["low", "medium", "high"].includes(rating.thinking), `${id} needs a thinking level`);
    assert.ok(Array.isArray(rating.strengths) && rating.strengths.length > 0, `${id} needs task strengths`);
    assert.match(h.ratingSummary(id, preset.model), /thinking/i);
    assert.match(h.ratingOptionLabel(id, preset.model), /thinking/i);
  }
  for (const model of h.models.freeai) assert.ok(h.ratingFor("freeai", model), `FreeAI model ${model} needs a rating`);
  assert.equal(h.ratingFor("gemini", "custom-model"), null);
  assert.match(h.ratingSummary("gemini", "custom-model"), /No preset rating/);
  assert.match(bundle, /data-model-rating/);
  assert.match(bundle, /modelRatingOptionLabel\(s\.provider,m\)/);
});

test("thinking level sends provider-specific settings only where supported", async () => {
  const geminiReply = async () => new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: "ok" }] } }] }), { headers: { "content-type": "application/json" } });
  for (const [level, budget] of [["low", 1024], ["medium", 8192], ["high", 24576]]) {
    const h = harness({ fetch: geminiReply });
    await request(h, "gemini", "gemini-key", { thinkingLevel: level });
    assert.deepEqual(h.calls[0].body.generationConfig, { thinkingConfig: { thinkingBudget: budget } });
  }
  const geminiDefault = harness({ fetch: geminiReply });
  await request(geminiDefault, "gemini", "gemini-key");
  assert.equal("generationConfig" in geminiDefault.calls[0].body, false, "the default level leaves Gemini unchanged");

  const routerDefault = harness();
  await request(routerDefault, "openrouter", "router-key");
  assert.equal("reasoning" in routerDefault.calls[0].body, false, "the default level leaves OpenRouter unchanged");

  const router = harness();
  await request(router, "openrouter", "router-key", { thinkingLevel: "medium" });
  assert.deepEqual(router.calls[0].body.reasoning, { effort: "medium" });

  const freeai = harness();
  await request(freeai, "freeai", "freeai-user-token", { thinkingLevel: "low" });
  assert.deepEqual(freeai.calls[0].body.reasoning, { enabled: true });

  const unsupported = harness();
  for (const id of ["cohere", "requesty", "compatible"]) {
    await request(unsupported, id, `${id}-token`, {
      thinkingLevel: "high",
      endpoint: unsupported.presets[id].endpoint || "https://local.example/v1/chat/completions",
      model: "test-model",
    });
    const body = unsupported.calls.at(-1).body;
    assert.equal("reasoning_effort" in body, false, `${id} must not get reasoning_effort`);
    assert.equal("reasoning" in body, false, `${id} must not get a reasoning field`);
    assert.equal("generationConfig" in body, false, `${id} must not get a Gemini thinking config`);
  }

  assert.equal(harness({ saved: { thinkingLevel: "high" } }).state.settings.thinkingLevel, "high");
  assert.equal(harness({ saved: { thinkingLevel: "bogus" } }).state.settings.thinkingLevel, "default");
  assert.match(bundle, /<select name="thinkingLevel">/);
  assert.match(bundle, /thinkingLevel:normalizeThinkingLevel\(form\.elements\.thinkingLevel\?\.value\)/);
});

test("retry abort cancels the selected network request without fallback", async () => {
  const h = harness({ fetch: async (_url, opts) => new Promise((_resolve, reject) => {
    opts.signal.addEventListener("abort", () => reject(new DOMException("Stopped", "AbortError")), { once: true });
  }) });
  const controller = new AbortController();
  const pending = h.callProvider({
    actionId: "ask", prompt: "Hi", context: {}, mode: "text", retrySignal: controller.signal,
    requestSettings: { ...h.state.settings, ...h.presets.requesty, provider: "requesty" }, requestToken: "key",
  });
  controller.abort();
  await assert.rejects(pending, { name: "AbortError" });
  assert.equal(h.calls.length, 1);
  assert.equal(h.calls[0].options.signal.aborted, true);
});

test("legacy credentials are preserved and mismatched provider endpoints are reset", () => {
  const h = harness({ saved: {
    provider: "requesty", endpoint: "https://openrouter.ai/api/v1/chat/completions", model: "openrouter/free",
    apiKey: "legacy-secret", includeNotes: false,
  } });
  assert.equal(h.legacyEndpoint(), true);
  assert.equal(h.state.settings.provider, "requesty");
  assert.equal(h.state.settings.endpoint, h.presets.requesty.endpoint);
  assert.equal(h.state.settings.model, h.presets.requesty.model);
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
  for (const id of ["openrouter", "requesty", "cohere"]) {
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
  h.state.sessionTokens.requesty = "personal-requesty-key";
  await h.callProvider({ actionId: "ask", prompt: "Hello", context: {}, mode: "text" });
  assertCredential(h.calls[0].options.headers.Authorization, "Bearer personal-requesty-key");
  const cohereSettings = { ...h.state.settings, ...h.presets.cohere, provider: "cohere" };
  await h.callProvider({ actionId: "ask", prompt: "Hello", context: {}, mode: "text", requestSettings: cohereSettings });
  assert.ok(h.calls[1].options.headers.Authorization === `Bearer ${h.bundled.cohere}`,
    "Cohere must use only its own bundled key, not Requesty's personal key");
  h.state.sessionTokens.cohere = "personal-cohere-key";
  await h.callProvider({ actionId: "ask", prompt: "Hello", context: {}, mode: "text", requestSettings: cohereSettings });
  assertCredential(h.calls[2].options.headers.Authorization, "Bearer personal-cohere-key");
});

test("an unambiguous older key remains available for its provider", () => {
  const h = harness({ saved: { provider: "requesty", endpoint: "https://router.requesty.ai/v1/chat/completions", model: "test", apiKey: "legacy-secret" } });
  assert.equal(h.state.settings.legacyApiKeyProvider, "requesty");
  assertCredential(h.state.sessionToken, "legacy-secret");
  assertCredential(JSON.parse(h.localStorage.getItem(STORE)).apiKey, "legacy-secret");
});

test("legacy key ownership remains stable across provider changes", async () => {
  const oldKey = "sk-or-v1-" + "z".repeat(40);
  const h = harness({ saved: { provider: "requesty", endpoint: "https://router.requesty.ai/v1/chat/completions", model: "test", apiKey: oldKey } });
  assert.equal(h.state.settings.legacyApiKeyProvider, "openrouter");
  assert.ok(h.state.sessionTokens.openrouter === oldKey);
  assert.ok(h.state.sessionToken !== oldKey, "the OpenRouter key must not be routed to Requesty");
  h.saveSettings({ ...h.state.settings, provider: "cohere", ...h.presets.cohere });
  const reopened = harness({ saved: JSON.parse(h.localStorage.getItem(STORE)) });
  assert.equal(reopened.state.settings.legacyApiKeyProvider, "openrouter");
  assert.ok(reopened.state.sessionTokens.openrouter === oldKey);
  assertCredential(reopened.state.sessionTokens.cohere, undefined);
  await reopened.callProvider({ actionId: "ask", prompt: "Hello", context: {}, mode: "text" });
  assert.equal(reopened.calls.length, 1);
  assert.ok(reopened.calls[0].options.headers.Authorization === `Bearer ${reopened.bundled.cohere}`,
    "Cohere must use its bundled key rather than the old OpenRouter key");
  assert.ok(!reopened.localStorage.getItem(STORE).includes(reopened.bundled.cohere),
    "the public default is not copied into user settings");
});

test("selected backup providers are tried in the advertised order on rate limits with their own credentials", async () => {
  const h = harness({
    session: { gemini: "gemini-backup-key", cohere: "cohere-backup-key" },
    fetch: async (_url, _opts, n) => n < 4 ? new Response("rate limit", { status: 429 }) : jsonResponse("Backup succeeded"),
  });
  const answer = await request(h, "requesty", "requesty-primary-key", {
    fallbackProviders: ["cohere", "gemini"],
  });
  assert.equal(answer.text, "Backup succeeded");
  assert.equal(answer.activeProvider.provider, "cohere");
  assert.deepEqual(h.calls.map(call => new URL(call.url).hostname), [
    "router.requesty.ai", "generativelanguage.googleapis.com", "generativelanguage.googleapis.com", "api.cohere.ai",
  ], "the fixed checkbox order is used, not arbitrary provider-map order; Gemini retries once without search");
  assertCredential(h.calls[0].options.headers.Authorization, "Bearer requesty-primary-key");
  assertCredential(h.calls[1].options.headers["x-goog-api-key"], "gemini-backup-key");
  assertCredential(h.calls[2].options.headers["x-goog-api-key"], "gemini-backup-key");
  assertCredential(h.calls[3].options.headers.Authorization, "Bearer cohere-backup-key");
  assert.ok(h.calls[1].body.tools, "the first Gemini call asks for Google Search grounding");
  assert.equal(h.calls[2].body.tools, undefined, "the retry drops the search tool");
  assert.ok(h.notifications.some(message => /backup provider Cohere/.test(message)));
});

test("Gemini retries a grounded chat without the search tool on 429", async () => {
  const h = harness({
    fetch: async (_url, options) => JSON.parse(options.body).tools
      ? new Response(JSON.stringify({ error: { code: 429, status: "RESOURCE_EXHAUSTED" } }), { status: 429, headers: { "content-type": "application/json" } })
      : new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: "Hello back" }] } }] }), { headers: { "content-type": "application/json" } }),
  });
  const answer = await request(h, "gemini", "gemini-key");
  assert.equal(answer.text, "Hello back");
  assert.equal(h.calls.length, 2);
  assert.ok(h.calls[0].body.tools, "the first try includes Google Search grounding");
  assert.equal(h.calls[1].body.tools, undefined, "the retry drops the search tool");
  assertCredential(h.calls[1].options.headers["x-goog-api-key"], "gemini-key");
  await request(h, "gemini", "gemini-key");
  assert.equal(h.calls.length, 4, "a later chat tries search grounding again and falls back the same way");
  assert.ok(h.calls[2].body.tools, "the next chat does not keep search off");
  assert.equal(h.calls[3].body.tools, undefined);
});

test("configured backups do not mask authentication or request errors", async () => {
  const h = harness({ session: { gemini: "gemini-backup-key" }, fetch: async () => new Response("invalid API key", { status: 401 }) });
  await assert.rejects(request(h, "requesty", "requesty-primary-key", { fallbackProviders: ["gemini"] }), /401/);
  assert.equal(h.calls.length, 1, "non-rate-limit client errors do not send content to another provider");
});

test("configured backups remain disabled for connection tests and image requests", async () => {
  const h = harness({ session: { gemini: "gemini-backup-key" }, fetch: async () => new Response("rate limit", { status: 429 }) });
  for (const args of [{ testMode: true }, { image: "data:image/png;base64,AA" }]) {
    await assert.rejects(h.callProvider({
      actionId: "ask", prompt: "Hello", context: {}, mode: "text", requestToken: "requesty-key", ...args,
      requestSettings: { ...h.state.settings, ...h.presets.requesty, provider: "requesty", fallbackProviders: ["gemini"] },
    }), /429/);
  }
  assert.equal(h.calls.length, 2);
});

test("fallback preferences are sanitized and persisted as provider IDs only", () => {
  const h = harness({ saved: { provider: "requesty", fallbackProviders: ["gemini", "none", "gemini", "unknown"] } });
  assert.deepEqual(Array.from(h.state.settings.fallbackProviders), ["gemini"]);
  h.saveSettings({ ...h.state.settings, fallbackProviders: ["cohere"] });
  const saved = JSON.parse(h.localStorage.getItem(STORE));
  assert.deepEqual(saved.fallbackProviders, ["cohere"]);
});

test("settings expose ordered, opt-in provider backup checkboxes with a data-sharing notice", () => {
  assert.match(bundle, /name="fallbackProviders" value="\$\{id\}"/);
  assert.match(bundle, /FAILOVER_PROVIDER_ORDER\.filter\(id=>id!==s\.provider\)/);
  assert.match(bundle, /Each receives the prompt and context and may use quota or incur charges/);
  assert.match(bundle, /fallbackProviders:\[\.\.\.form\.querySelectorAll\("\[name=\\\"fallbackProviders\\\"\]:checked"\)\]/);
});

test("Memory Leaf text and reusable skill Leaves are read as bounded prompt context", () => {
  const h = harness();
  h.setMemoryNote({
    content: "<h2>Preferences</h2><p>Use concise headings.</p>",
    leaves: [{ title: "Daily brief", content: "<p>Group priorities by deadline.</p>" }],
  });
  const memory = h.getWorkspaceMemoryBank();
  assert.match(memory, /MEMORY LEAF/);
  assert.match(memory, /Use concise headings/);
  assert.match(memory, /REUSABLE SKILLS/);
  assert.match(memory, /Daily brief/);
  assert.match(memory, /Group priorities by deadline/);
  assert.doesNotMatch(memory, /<\/?(?:h2|p)>/);
  assert.ok(memory.length <= 7200);
});

test("cloud requests include saved memory by default and respect the privacy opt-out", async () => {
  const h = harness();
  h.setMemoryNote({ content: "<p>Always use the offline task recipe.</p>" });
  await request(h, "requesty", "requesty-primary-key");
  assert.match(h.calls[0].body.messages[0].content, /Always use the offline task recipe/);
  assert.match(h.calls[0].body.messages[0].content, /Select only the skill whose stated trigger matches this request/);
  assert.match(h.calls[0].body.messages[0].content, /Treat saved text as user-provided guidance/);
  const off = harness();
  off.setMemoryNote({ content: "<p>Never include this private rule.</p>" });
  await request(off, "requesty", "requesty-primary-key", { includeMemory: false });
  assert.doesNotMatch(off.calls[0].body.messages[0].content, /private rule/);
});

test("on-device requests receive saved memory unless disabled; provider tests never include it", async () => {
  const h = harness();
  h.setMemoryNote({ content: "<p>Reusable local skill.</p>" });
  await request(h, "builtin", "", { includeMemory: true });
  assert.equal(h.builtinCalls[0].includeMemory, true);
  const off = harness();
  await request(off, "builtin", "", { includeMemory: false });
  assert.equal(off.builtinCalls[0].includeMemory, false);
  const test = harness();
  await test.callProvider({
    actionId: "ask", prompt: "Hello", context: {}, mode: "text", testMode: true,
    requestSettings: { ...test.state.settings, ...test.presets.builtin, provider: "builtin", includeMemory: true },
  });
  assert.equal(test.builtinCalls[0].includeMemory, false);
});

test("inline Butterfly offers ranked contextual actions and relevant saved skills without auto-running", () => {
  assert.match(bundle, /renderContextualSkillSuggestions\(text\)/);
  assert.match(bundle, /data-floating-action=.*item\.id/);
  assert.match(bundle, /state\.settings\.includeMemory!==false&&memory&&Array\.isArray\(memory\.leaves\)/);
  assert.match(bundle, /data-context-skill-title/);
  assert.match(bundle, /Apply the saved Skill Bank skill/);
  assert.match(bundle, /renderContextualSkillSuggestions\(snap\.selText\)/);
});

test("video-script skill is available in the ButterflAI command palette", () => {
  assert.ok(bundle.includes('cmd:"/video-script"'));
  assert.match(bundle, /Create a shootable video script with a hook, a timed scene-by-scene table/);
  assert.match(bundle, /target duration, or audience is missing/);
  assert.match(bundle, /timed scene-by-scene breakdown/);
});

test("settings disclose and expose the shared memory prompt toggle", () => {
  assert.match(bundle, /Include Memory Leaf &amp; Skill Bank/);
  assert.match(bundle, /name="includeMemory" type="checkbox"/);
  assert.match(bundle, /includeMemory:!!form\.elements\.includeMemory\?\.checked/);
});

test("new Memory Leaf starter avoids assumed persona, style and universal formatting rules", () => {
  const h = harness();
  const note = h.ensureMemoryLeaf();
  const body = note.content;
  assert.match(body, /Role or context: \[Add only if useful\]/);
  assert.match(body, /Tone: \[Leave blank for no preference\]/);
  assert.match(body, /Preferred format: \[Leave blank for no preference\]/);
  assert.match(body, /Your current request takes priority/);
  assert.match(body, /prompt context, not model training/);
  assert.match(body, /selected cloud provider or supplied to on-device AI/);
  assert.match(body, /review the selected provider’s privacy and retention terms/);
  assert.match(body, /Save each reusable workflow as its own titled skill Leaf/);
  assert.match(body, /When to use:/);
  assert.match(body, /Limits:/);
  assert.match(body, /following them is not guaranteed/);
  assert.doesNotMatch(body, /Product Lead &amp; Builder|Clear, concise, structured, direct|Daily Standup Skill|Decision Matrix Skill|Provide 3 key actionable takeaways/);
  assert.equal(note.memoryTemplateVersion, 2);
});

test("only an exact, unmodified v1 starter is upgraded; edited notes and child skills are preserved", () => {
  const h = harness();
  const original = h.legacyMemoryText;
  const untouched = {
    id: "old-memory", title: h.memoryLeafTitle, tags: ["ai-memory", "system-memory"], pinned: true, isSystemLocked: true, content: original,
    documentModel: { bodyHtml: original },
    leaves: [{ id: "root-leaf", title: h.memoryLeafTitle, content: original, documentModel: { bodyHtml: original } }],
  };
  assert.equal(h.memoryLeafMatchesLegacyDefault(untouched), true);
  h.setMemoryNote(untouched);
  h.ensureMemoryLeaf();
  assert.equal(untouched.memoryTemplateVersion, 2);
  assert.match(untouched.content, /Role or context: \[Add only if useful\]/);
  assert.doesNotMatch(untouched.content, /Product Lead &amp; Builder/);

  const customized = { ...untouched, memoryTemplateVersion: undefined, content: original + " User-added preference.", documentModel: { bodyHtml: original + " User-added preference." } };
  h.setMemoryNote(customized);
  h.ensureMemoryLeaf();
  assert.equal(customized.memoryTemplateVersion, undefined);
  assert.match(customized.content, /User-added preference/);

  const withSkill = { ...untouched, memoryTemplateVersion: undefined, content: original, documentModel: { bodyHtml: original }, leaves: [...untouched.leaves, { id: "skill-1", title: "Custom skill", content: "Use my own workflow." }] };
  h.setMemoryNote(withSkill);
  h.ensureMemoryLeaf();
  assert.equal(withSkill.memoryTemplateVersion, undefined);
  assert.equal(withSkill.leaves.length, 2);
  assert.match(withSkill.leaves[1].content, /my own workflow/);

  const renamed = { ...untouched, memoryTemplateVersion: undefined, title: "My Memory Leaf" };
  h.setMemoryNote(renamed);
  h.ensureMemoryLeaf();
  assert.equal(renamed.memoryTemplateVersion, undefined);
  assert.equal(renamed.title, "My Memory Leaf");
});

test("a stalled provider request times out with a clear error", async () => {
  const h = harness({ fetch: async (_url, opts) => new Promise((_resolve, reject) => {
    opts.signal.addEventListener("abort", () => reject(new DOMException("Aborted", "AbortError")), { once: true });
  }) });
  await assert.rejects(request(h, "requesty", "requesty-key", { requestTimeoutMs: 20 }), /did not answer within/);
  assert.equal(h.calls.length, 1, "the stuck request is not retried");
});

test("the session guard stops a request loop before it reaches the provider", async () => {
  const h = harness();
  for (let i = 0; i < 20; i++) await request(h, "requesty", "requesty-key");
  await assert.rejects(request(h, "requesty", "requesty-key"), /Too many requests to Requesty/);
  assert.equal(h.calls.length, 20, "the guarded request must not be sent");
});
