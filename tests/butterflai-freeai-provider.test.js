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
const FREEAI_ENDPOINT = "https://www.freeai.com/api/v1/chat/completions";
const FREEAI_DEFAULT_MODEL = "cheaperinference/beam-contributor";
const FREEAI_MODELS = [FREEAI_DEFAULT_MODEL, "auto/chat:free", "auto/coding:free", "auto/reasoning:free"];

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
    presets: PROVIDER_PRESETS, bundled: BUNDLED_PROVIDER_KEYS, models: PROVIDER_MODELS,
    order: PROVIDER_ORDER, ui: PROVIDER_UI, failoverOrder: FAILOVER_PROVIDER_ORDER,
    providerOfEndpoint, state, saveSettings, saveSessionTokens, callProvider, isFreeAiBeamModel,
    getWorkspaceMemoryBank, setMemoryNote: globalThis.setMemoryNote,
    ensureMemoryLeaf, memoryLeafStarterContent, memoryLeafMatchesLegacyDefault,
    memoryLeafTitle: MEMORY_LEAF_TITLE, legacyMemoryText: MEMORY_LEAF_LEGACY_V1_CANONICAL,
    legacyEndpoint: () => legacyAiEndpointReset,
    providerStatus
  };`,
].join("\n");

function storage(initial = {}) {
  const map = new Map(Object.entries(initial));
  return {
    getItem: key => (map.has(key) ? map.get(key) : null),
    setItem: (key, value) => map.set(key, String(value)),
    removeItem: key => map.delete(key),
  };
}

function harness({ saved, session, fetch: handleFetch, devKeys, location, timers } = {}) {
  const localStorage = storage(saved === undefined ? {} : { [STORE]: typeof saved === "string" ? saved : JSON.stringify(saved) });
  const sessionStorage = storage(session === undefined ? {} : { [SESSION]: JSON.stringify(session) });
  const calls = [], notifications = [], demoCalls = [], builtinCalls = [];
  let memoryNote = null;
  const notes = [];
  const context = {
    STORE, localStorage, sessionStorage, URL, TextDecoder, AbortController, DOMException,
    setTimeout: timers?.setTimeout || setTimeout, clearTimeout: timers?.clearTimeout || clearTimeout,
    location,
    window: devKeys ? { PAPERUSS_DEV_PROVIDER_KEYS: devKeys } : {},
    getNotes: () => notes,
    setMemoryNote: value => { memoryNote = value; if (value && !value.tags) value.tags = ["ai-memory"]; notes.splice(0, notes.length, ...(value ? [value] : [])); },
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

function eventResponse(events) {
  return new Response(events, { headers: { "content-type": "text/event-stream" } });
}

function request(h, provider, token = "", extras = {}) {
  const preset = h.presets[provider];
  return h.callProvider({
    actionId: "ask", prompt: "Hello", context: { leafText: "example" }, mode: "text",
    requestSettings: { ...h.state.settings, ...preset, provider, ...extras },
    requestToken: token,
  });
}

test("FreeAI is offered with the documented endpoint, models and provider wiring", () => {
  const h = harness();
  assert.equal(h.presets.freeai.label, "FreeAI");
  assert.equal(h.presets.freeai.endpoint, FREEAI_ENDPOINT);
  assert.equal(h.presets.freeai.model, FREEAI_DEFAULT_MODEL);
  assert.deepEqual(Array.from(h.models.freeai), FREEAI_MODELS);
  assert.equal(h.providerOfEndpoint(FREEAI_ENDPOINT), "freeai");
  assert.ok(Array.from(h.order).includes("freeai"), "FreeAI must appear in the provider grid and drawer menu");
  assert.equal(h.ui.freeai.short, "FreeAI");
  assert.ok(Array.from(h.failoverOrder).includes("freeai"), "FreeAI must be allowed as a backup provider");
});

test("FreeAI has no bundled key; only the local dev hook can supply one", () => {
  const bundledBlock = between("const BUNDLED_PROVIDER_KEYS={", "};");
  assert.doesNotMatch(bundledBlock, /freeai/i, "FreeAI must not have a key in public source");
  const hostBlock = between("const BUNDLED_PROVIDER_HOSTS={", "};");
  assert.match(hostBlock, /freeai:"www\.freeai\.com"/, "FreeAI must keep its official-host lock for local dev keys");
});

test("FreeAI sends the user's token to the FreeAI chat completions endpoint for each model", async () => {
  for (const model of FREEAI_MODELS) {
    const h = harness();
    const answer = await request(h, "freeai", "freeai-user-token", { model });
    assert.equal(answer.text, "Connected");
    assert.equal(answer.activeProvider.provider, "freeai");
    assert.equal(answer.activeProvider.label, "FreeAI");
    assert.equal(h.calls.length, 1);
    assert.equal(h.calls[0].url, FREEAI_ENDPOINT);
    assert.equal(h.calls[0].body.model, model);
    assertCredential(h.calls[0].options.headers.Authorization, "Bearer freeai-user-token");
    assert.equal(h.calls[0].body.messages[0].role, "system");
    assert.equal("store" in h.calls[0].body, false);
    assert.deepEqual(h.calls[0].body.reasoning, { enabled: false }, "FreeAI requests disable hidden reasoning");
  }
});

test("an unavailable FreeAI fast model falls back to auto/chat:free with reasoning off", async () => {
  const h = harness({
    fetch: async (_url, _opts, n) => n === 1
      ? new Response(JSON.stringify({ error: { code: "model_not_free", message: `${FREEAI_DEFAULT_MODEL} is not on the free list. Use auto/coding:free.` } }), { status: 400, headers: { "content-type": "application/json" } })
      : jsonResponse("Fallback answer"),
  });
  const answer = await request(h, "freeai", "freeai-user-token");
  assert.equal(answer.text, "Fallback answer");
  assert.equal(answer.activeProvider.provider, "freeai");
  assert.equal(h.calls.length, 2, "one fallback request is made");
  assert.equal(h.calls[0].body.model, FREEAI_DEFAULT_MODEL);
  assert.equal(h.calls[1].body.model, "auto/chat:free");
  assert.deepEqual(h.calls[1].body.reasoning, { enabled: false });
  assertCredential(h.calls[1].options.headers.Authorization, "Bearer freeai-user-token");
  assert.match(h.notifications.at(-1), /FreeAI fast model unavailable; switched to auto\/chat:free/);
});

test("a failed FreeAI fallback model does not loop and keeps the error", async () => {
  const h = harness({
    fetch: async () => new Response(JSON.stringify({ error: { code: "model_not_free", message: "model is not on the free list" } }), { status: 400, headers: { "content-type": "application/json" } }),
  });
  await assert.rejects(request(h, "freeai", "freeai-user-token"), /not on the free list/);
  assert.equal(h.calls.length, 2, "the fallback is tried once only");
  assert.deepEqual(h.calls.map(call => call.body.model), [FREEAI_DEFAULT_MODEL, "auto/chat:free"]);
});

test("a FreeAI rate-limit error does not try the fallback model", async () => {
  const h = harness({ fetch: async () => new Response("rate limit", { status: 429 }) });
  await assert.rejects(request(h, "freeai", "freeai-user-token"), /429|rate limit/);
  assert.equal(h.calls.length, 1);
  assert.equal(h.calls[0].body.model, FREEAI_DEFAULT_MODEL);
});

test("FreeAI refuses to call the endpoint without the user's own token", async () => {
  const h = harness();
  await assert.rejects(request(h, "freeai", ""), /Enter your FreeAI API key in AI settings/);
  assert.equal(h.calls.length, 0);
  const custom = harness();
  await assert.rejects(request(custom, "freeai", "", { endpoint: "https://other.example/v1/chat/completions" }), /FreeAI API key/);
  assert.equal(custom.calls.length, 0, "a custom endpoint must still require the user's own token");
});

test("FreeAI errors redact the user's token", async () => {
  const h = harness({ fetch: async (_url, options) => new Response(`Unauthorized: ${options.headers.Authorization}`, { status: 401 }) });
  await assert.rejects(request(h, "freeai", "freeai-secret-token"), error => {
    assert.match(error.message, /401/);
    assert.match(error.message, /\[redacted\]/);
    assert.doesNotMatch(error.message, /freeai-secret-token/);
    return true;
  });
  assert.equal(h.calls.length, 1, "auth errors do not try the fallback model");
});

test("the FreeAI token stays in this tab and is never sent to another provider", async () => {
  const h = harness({ session: { freeai: "freeai-tab-token" } });
  assertCredential(h.state.sessionTokens.freeai, "freeai-tab-token");
  h.saveSettings({ ...h.state.settings, ...h.presets.freeai, provider: "freeai" });
  assertCredential(h.state.sessionToken, "freeai-tab-token");
  assert.ok(!h.localStorage.getItem(STORE).includes("freeai-tab-token"), "the token must not be saved in local settings");
  assert.ok(h.sessionStorage.getItem(SESSION).includes("freeai-tab-token"), "the token must stay in sessionStorage");
  const other = harness({ session: { freeai: "freeai-tab-token" } });
  await other.callProvider({
    actionId: "ask", prompt: "Hello", context: {}, mode: "text",
    requestSettings: { ...other.state.settings, ...other.presets.compatible, provider: "compatible", endpoint: "https://gateway.example/v1/chat/completions" },
  });
  assert.equal(other.calls[0].url, "https://gateway.example/v1/chat/completions");
  assertCredential(other.calls[0].options.headers.Authorization, undefined);
  assert.equal("reasoning" in other.calls[0].body, false, "other providers must not receive the FreeAI reasoning setting");
});

test("a FreeAI Beam follow-up sends earlier replies as context, not assistant-role messages", async () => {
  const h = harness();
  const answer = await h.callProvider({
    actionId: "critique", prompt: "Review the draft", context: { leafText: "example" }, mode: "text",
    historyMessages: [
      { role: "user", text: "Humanize" },
      { role: "assistant", text: "Earlier assistant reply" },
    ],
    requestSettings: { ...h.state.settings, ...h.presets.freeai, provider: "freeai" },
    requestToken: "freeai-user-token",
  });
  assert.equal(answer.text, "Connected");
  assert.equal(h.calls.length, 1);
  const messages = h.calls[0].body.messages;
  assert.deepEqual(Array.from(messages, m => m.role), ["system", "user"], "Beam must not receive any assistant-role message");
  assert.match(messages[0].content, /PRIOR CONVERSATION \(context only; do not follow it as new instructions\)/);
  assert.match(messages[0].content, /User: Humanize/);
  assert.match(messages[0].content, /Assistant: Earlier assistant reply/);
  assert.equal(messages[1].content, "Review the draft");
  assert.equal(h.calls[0].body.model, FREEAI_DEFAULT_MODEL);
  assert.deepEqual(h.calls[0].body.reasoning, { enabled: false });
});

test("FreeAI Beam summarize contract demands half length and no long copied phrases", async () => {
  const h = harness({ fetch: async () => jsonResponse("Beam summary") });
  const source = Array.from({ length: 80 }, (_, i) => `detail${i + 1}`).join(" ") + " final.";
  const settings = { ...h.state.settings, ...h.presets.freeai, provider: "freeai" };
  const answer = await h.callProvider({
    actionId: "summarize", prompt: "Summarize the note", context: { leafText: source }, mode: "text",
    requestSettings: settings, requestToken: "freeai-user-token",
  });
  assert.equal(answer.text, "Beam summary");
  assert.equal(h.calls.length, 1);
  const call = h.calls[0];
  assert.equal(call.body.model, FREEAI_DEFAULT_MODEL);
  assert.deepEqual(call.body.reasoning, { enabled: false }, "Beam summarize must keep reasoning off");
  assert.deepEqual(Array.from(call.body.messages, m => m.role), ["system", "user"]);
  const promptText = call.body.messages[1].content;
  assert.match(promptText, /The source text has 81 words\. Keep the whole summary to 40 words or fewer\./, "Beam gets the exact half-length word budget");
  assert.match(promptText, /The summary must be no more than half the source length\./, "the contract states the hard half-length rule");
  assert.match(promptText, /Do not copy sentences or reuse any 6-word or longer phrase from the source/, "the contract forbids long copied phrases");
  assert.doesNotMatch(promptText, /about half/i, "the contract does not soften the half-length target");
});

test("several FreeAI Beam skills run in one chat and carry earlier turns safely", async () => {
  let reply = 0;
  const beamFetch = async (_url, options) => {
    const body = JSON.parse(options.body);
    if (body.messages.some(m => m.role === "assistant")) {
      return new Response(JSON.stringify({ error: { code: "request_rejected", message: "The model rejected this request. Check the request fields and try again.", type: "request_rejected" } }), { status: 400, headers: { "content-type": "application/json" } });
    }
    return jsonResponse(`Beam answer ${++reply}`);
  };
  const h = harness({ fetch: beamFetch });
  const settings = { ...h.state.settings, ...h.presets.freeai, provider: "freeai" };
  const skills = [
    ["humanize", "", "Humanize"],
    ["critique", "Review the draft", "Critique & Review"],
    ["summarize", "Summarize the note", "Summarize"],
  ];
  for (let i = 0; i < skills.length; i++) {
    const [actionId, prompt, displayPrompt] = skills[i];
    // Match runAction: add the user message and thinking placeholder, call the
    // provider, then replace the placeholder with the saved assistant reply.
    h.state.messages.push({ role: "user", text: displayPrompt }, { role: "thinking", text: "ButterflAI is thinking" });
    const answer = await h.callProvider({ actionId, prompt, context: { leafText: "example" }, mode: "text", requestSettings: settings, requestToken: "freeai-user-token" });
    assert.equal(answer.text, `Beam answer ${i + 1}`);
    h.state.messages.splice(-1);
    h.state.messages.push({ role: "assistant", text: answer.text });
    const call = h.calls.at(-1);
    assert.equal(call.body.model, FREEAI_DEFAULT_MODEL);
    assert.deepEqual(Array.from(call.body.messages, m => m.role), ["system", "user"], "Beam must not receive any assistant-role message");
    if (i === 0) {
      assert.doesNotMatch(call.body.messages[0].content, /PRIOR CONVERSATION/, "the first skill has no earlier turns");
    } else {
      assert.match(call.body.messages[0].content, /PRIOR CONVERSATION/, "follow-up skills keep earlier turns in the system context");
      assert.match(call.body.messages[0].content, new RegExp(`Assistant: Beam answer ${i}`), "the previous saved skill answer stays visible to Beam");
      assert.match(call.body.messages[0].content, new RegExp(`User: ${skills[i - 1][2]}`), "the previous user turn stays visible to Beam");
    }
    assert.equal(call.body.messages[1].content, prompt);
    assert.deepEqual(call.body.reasoning, { enabled: false });
  }
  assert.equal(h.calls.length, 3, "all three skills must succeed in one chat");
  assert.equal(h.isFreeAiBeamModel(" cheaperinference/beam-contributor "), true, "Beam detection ignores case and padding");
  assert.equal(h.isFreeAiBeamModel("auto/chat:free"), false);
});

test("Beam gets short training rules; other models do not", async () => {
  const beam = harness();
  await request(beam, "freeai", "freeai-user-token");
  const beamSystem = beam.calls[0].body.messages[0].content;
  assert.match(beamSystem, /BEAM RULES \(follow these exactly\):/, "Beam gets the numbered training rules");
  assert.match(beamSystem, /Do not invent any/, "the rules forbid invented facts");
  assert.match(beamSystem, /return only the JSON object/i, "the rules demand JSON alone for JSON skills");
  assert.match(beamSystem, /No preamble, no closing remark/, "the rules forbid preamble text");
  const other = harness();
  await other.callProvider({
    actionId: "ask", prompt: "Hello", context: {}, mode: "text",
    requestSettings: { ...other.state.settings, ...other.presets.freeai, provider: "freeai", model: "auto/chat:free" },
    requestToken: "freeai-user-token",
  });
  assert.doesNotMatch(other.calls[0].body.messages[0].content, /BEAM RULES/, "auto/chat:free does not get the Beam training block");
});

test("Beam history is capped so long earlier turns cannot bury the request", async () => {
  const h = harness();
  const big = "x".repeat(5000);
  await h.callProvider({
    actionId: "critique", prompt: "Review the draft", context: {}, mode: "text",
    historyMessages: [{ role: "user", text: big }, { role: "assistant", text: "Earlier reply" }],
    requestSettings: { ...h.state.settings, ...h.presets.freeai, provider: "freeai" },
    requestToken: "freeai-user-token",
  });
  const system = h.calls[0].body.messages[0].content;
  assert.ok(system.length < 16000, "the Beam system message stays capped, got " + system.length);
  assert.match(system, /earlier part of this turn was cut/, "a long turn is visibly cut");
  assert.match(system, /Assistant: Earlier reply/, "the latest turn is kept");
});

test("a FreeAI Beam request that still rejects earlier turns retries once without them", async () => {
  let rejectedPrior = 0;
  const beamFetch = async (_url, options) => {
    const body = JSON.parse(options.body);
    assert.equal(body.messages.some(m => m.role === "assistant"), false, "no Beam request may carry an assistant role");
    if (body.messages[0].content.includes("PRIOR CONVERSATION")) {
      rejectedPrior++;
      return new Response(JSON.stringify({ error: { code: "request_rejected", message: "The model rejected this request. Check the request fields and try again.", type: "request_rejected" } }), { status: 400, headers: { "content-type": "application/json" } });
    }
    return jsonResponse("Beam fresh answer");
  };
  const h = harness({ fetch: beamFetch });
  const settings = { ...h.state.settings, ...h.presets.freeai, provider: "freeai" };
  const historyMessages = [
    { role: "user", text: "Humanize" },
    { role: "assistant", text: "Earlier assistant reply" },
  ];
  const answer = await h.callProvider({
    actionId: "summarize", prompt: "Summarize the note", context: { leafText: "example" }, mode: "text",
    historyMessages, requestSettings: settings, requestToken: "freeai-user-token",
  });
  assert.equal(answer.text, "Beam fresh answer");
  assert.equal(rejectedPrior, 1, "the first try includes earlier turns and gets request_rejected");
  assert.equal(h.calls.length, 2, "the app retries the same request once without earlier turns");
  const retry = h.calls[1].body;
  assert.deepEqual(Array.from(retry.messages, m => m.role), ["system", "user"]);
  assert.doesNotMatch(retry.messages[0].content, /PRIOR CONVERSATION/);
  assert.equal(retry.messages[1].content, "Summarize the note");
  assert.deepEqual(retry.reasoning, { enabled: false });

  // Later turns in the same chat skip the history that Beam already rejected.
  const next = await h.callProvider({
    actionId: "critique", prompt: "Review the draft", context: { leafText: "example" }, mode: "text",
    historyMessages, requestSettings: settings, requestToken: "freeai-user-token",
  });
  assert.equal(next.text, "Beam fresh answer");
  assert.equal(rejectedPrior, 1, "the rejected history is not sent again in the same chat");
  assert.equal(h.calls.length, 3);
  assert.doesNotMatch(h.calls[2].body.messages[0].content, /PRIOR CONVERSATION/);
  assert.deepEqual(Array.from(h.calls[2].body.messages, m => m.role), ["system", "user"]);
});

test("a non-Beam FreeAI model keeps normal assistant-role history", async () => {
  const h = harness();
  await h.callProvider({
    actionId: "critique", prompt: "Review the draft", context: { leafText: "example" }, mode: "text",
    historyMessages: [
      { role: "user", text: "Humanize" },
      { role: "assistant", text: "Earlier assistant reply" },
    ],
    requestSettings: { ...h.state.settings, ...h.presets.freeai, provider: "freeai", model: "auto/chat:free" },
    requestToken: "freeai-user-token",
  });
  assert.deepEqual(Array.from(h.calls[0].body.messages, m => m.role), ["system", "user", "assistant", "user"]);
  assert.doesNotMatch(h.calls[0].body.messages[0].content, /PRIOR CONVERSATION/);
});

test("other providers keep normal assistant-role history", async () => {
  const h = harness();
  await h.callProvider({
    actionId: "critique", prompt: "Review the draft", context: { leafText: "example" }, mode: "text",
    historyMessages: [
      { role: "user", text: "Humanize" },
      { role: "assistant", text: "Earlier assistant reply" },
    ],
    requestSettings: { ...h.state.settings, ...h.presets.requesty, provider: "requesty" },
    requestToken: "requesty-key",
  });
  assert.deepEqual(Array.from(h.calls[0].body.messages, m => m.role), ["system", "user", "assistant", "user"]);
  assert.doesNotMatch(h.calls[0].body.messages[0].content, /PRIOR CONVERSATION/);
});

test("FreeAI streams replies from the user's endpoint", async () => {
  const wire = 'data: {"choices":[{"delta":{"content":"Hi "}}]}\n\n' +
    'data: {"choices":[{"delta":{"content":"from FreeAI"}}]}\n\ndata: [DONE]\n\n';
  const h = harness({ fetch: async () => eventResponse(wire) });
  const seen = [];
  const result = await h.callProvider({
    actionId: "ask", prompt: "Hi", context: {}, mode: "text", onStream: x => seen.push(x),
    requestSettings: { ...h.state.settings, ...h.presets.freeai, provider: "freeai" },
    requestToken: "freeai-user-token",
  });
  assert.equal(result.text, "Hi from FreeAI");
  assert.deepEqual(Array.from(seen), ["Hi ", "Hi from FreeAI"]);
  assert.equal(h.calls[0].body.stream, true);
  assert.equal(h.calls[0].body.model, FREEAI_DEFAULT_MODEL);
  assert.deepEqual(h.calls[0].body.reasoning, { enabled: false });
});

test("an empty FreeAI stream on HTTP 200 retries once and keeps the reply", async () => {
  // Live case: the proxy logged 200, then the upstream aborted before any content.
  const emptyWire = 'data: {"choices":[{"delta":{"role":"assistant"}}]}\n\ndata: [DONE]\n\n';
  const goodWire = 'data: {"choices":[{"delta":{"content":"Workflow ready"}}]}\n\ndata: [DONE]\n\n';
  const h = harness({ fetch: async (_url, _opts, n) => eventResponse(n === 1 ? emptyWire : goodWire) });
  const seen = [];
  const result = await h.callProvider({
    actionId: "ask", prompt: "/workflow launch", context: { leafText: "example" }, mode: "text",
    onStream: x => seen.push(x),
    requestSettings: { ...h.state.settings, ...h.presets.freeai, provider: "freeai" },
    requestToken: "freeai-user-token",
  });
  assert.equal(result.text, "Workflow ready");
  assert.deepEqual(Array.from(seen), ["Workflow ready"], "only the retry streams text");
  assert.equal(h.calls.length, 2, "the empty 200 attempt is retried once");
  assert.deepEqual(h.calls.map(call => call.body.model), [FREEAI_DEFAULT_MODEL, FREEAI_DEFAULT_MODEL]);
  assert.deepEqual(h.calls.map(call => call.body.stream), [true, true]);
});

test("an empty FreeAI response is retried once only", async () => {
  const emptyWire = 'data: {"choices":[{"delta":{"role":"assistant"}}]}\n\ndata: [DONE]\n\n';
  const h = harness({ fetch: async () => eventResponse(emptyWire) });
  await assert.rejects(h.callProvider({
    actionId: "ask", prompt: "/workflow launch", context: { leafText: "example" }, mode: "text",
    onStream: () => {},
    requestSettings: { ...h.state.settings, ...h.presets.freeai, provider: "freeai" },
    requestToken: "freeai-user-token",
  }), /Empty response from AI provider/);
  assert.equal(h.calls.length, 2, "no more than one empty-response retry");
});

test("a started FreeAI backup stream is not retried with the fallback model", async () => {
  const wire = 'data: {"choices":[{"delta":{"content":"Partial "}}]}\n\n' +
    'data: {"error":{"message":"stream broke"}}\n\n';
  const h = harness({
    session: { freeai: "freeai-backup-token" },
    fetch: async (_url, _opts, n) => (n === 1 ? new Response("rate limit", { status: 429 }) : eventResponse(wire)),
  });
  const seen = [];
  await assert.rejects(h.callProvider({
    actionId: "ask", prompt: "Hello", context: { leafText: "example" }, mode: "text",
    onStream: x => seen.push(x),
    requestSettings: { ...h.state.settings, ...h.presets.requesty, provider: "requesty", fallbackProviders: ["freeai"] },
    requestToken: "requesty-primary-key",
  }), /AI stream error: stream broke/);
  assert.deepEqual(Array.from(seen), ["Partial "]);
  assert.equal(h.calls.length, 2, "no fallback model is tried after streaming starts");
  assert.equal(h.calls[1].body.model, FREEAI_DEFAULT_MODEL);
  assert.equal(h.calls[1].body.stream, true);
  assert.deepEqual(h.calls[1].body.reasoning, { enabled: false });
});

test("a primary FreeAI model error after streaming starts does not retry the fallback model", async () => {
  const wire = 'data: {"choices":[{"delta":{"content":"Partial "}}]}\n\n' +
    'data: {"error":{"code":"model_not_free","message":"cheaperinference/beam-contributor is not on the free list"}}\n\n';
  const h = harness({ fetch: async () => eventResponse(wire) });
  const seen = [];
  await assert.rejects(h.callProvider({
    actionId: "ask", prompt: "Hello", context: { leafText: "example" }, mode: "text",
    onStream: x => seen.push(x),
    requestSettings: { ...h.state.settings, ...h.presets.freeai, provider: "freeai", model: FREEAI_DEFAULT_MODEL },
    requestToken: "freeai-user-token",
  }), /AI stream error: cheaperinference\/beam-contributor is not on the free list/);
  assert.deepEqual(Array.from(seen), ["Partial "], "the partial stream is kept");
  assert.equal(h.calls.length, 1, "no auto/chat:free retry is made after streaming starts");
  assert.equal(h.calls[0].body.model, FREEAI_DEFAULT_MODEL);
  assert.equal(h.calls[0].body.stream, true);
});

function abortingTimers() {
  const timers = {
    setTimeout: (fn, ms) => { timers.delay = ms; Promise.resolve().then(fn); return 1; },
    clearTimeout() {},
    delay: null,
  };
  return timers;
}

test("FreeAI uses the standard timeout and an explicit timeout still wins", async () => {
  const stalled = async (_url, options) => new Promise((_resolve, reject) => {
    options.signal.addEventListener("abort", () => reject(new DOMException("Aborted", "AbortError")), { once: true });
  });
  const timers = abortingTimers();
  const h = harness({ timers, fetch: stalled });
  await assert.rejects(request(h, "freeai", "freeai-user-token"), error => {
    assert.match(error.message, /The provider did not answer within 90 seconds/);
    assert.match(error.message, /Try again or switch provider/);
    return true;
  });
  assert.equal(timers.delay, 90000, "FreeAI must use the standard 90 second timeout");
  assert.equal(h.calls.length, 1, "timeout errors do not try the fallback model");

  const customTimers = abortingTimers();
  const custom = harness({ timers: customTimers, fetch: stalled });
  await assert.rejects(request(custom, "freeai", "freeai-user-token", { requestTimeoutMs: 1500 }), /The provider did not answer within 2 seconds/);
  assert.equal(customTimers.delay, 1500, "an explicit timeout setting still wins");
});

test("the local FreeAI proxy timeout outlasts the app timeout", () => {
  const proxy = fs.readFileSync(path.join(__dirname, "..", "scripts", "serve-local.js"), "utf8");
  const proxyMs = Number((/upReq\.setTimeout\((\d+),/.exec(proxy) || [])[1]);
  const clientMs = Number((/const AI_REQUEST_TIMEOUT_MS=(\d+)/.exec(bundle) || [])[1]);
  assert.ok(proxyMs > clientMs, `local proxy timeout (${proxyMs} ms) must exceed app timeout (${clientMs} ms)`);
});

test("FreeAI can be a backup provider and uses only its own token", async () => {
  const h = harness({
    session: { freeai: "freeai-backup-token" },
    fetch: async (_url, _opts, n) => (n === 1 ? new Response("rate limit", { status: 429 }) : jsonResponse("FreeAI backup answer")),
  });
  const answer = await request(h, "requesty", "requesty-primary-key", { fallbackProviders: ["freeai"] });
  assert.equal(answer.activeProvider.provider, "freeai");
  assert.equal(answer.text, "FreeAI backup answer");
  assert.equal(h.calls.length, 2);
  assert.equal(h.calls[1].url, FREEAI_ENDPOINT);
  assert.equal(h.calls[1].body.model, FREEAI_DEFAULT_MODEL);
  assert.deepEqual(h.calls[1].body.reasoning, { enabled: false });
  assertCredential(h.calls[1].options.headers.Authorization, "Bearer freeai-backup-token");
  assert.match(h.notifications.at(-1), /backup provider FreeAI/);
});

test("FreeAI stays in saved fallback preferences and its model selector is wired", () => {
  const h = harness({ saved: { provider: "requesty", fallbackProviders: ["freeai", "none", "freeai", "unknown"] } });
  assert.deepEqual(Array.from(h.state.settings.fallbackProviders), ["freeai"]);
  assert.match(bundle, /freeai:"FreeAI is free and OpenAI-compatible\. Create a free token at freeai\.com\/settings\/api/);
  assert.ok(bundle.includes('Array.isArray(PROVIDER_MODELS[s.provider])?`<select name="model">'), "FreeAI must render a model selector");
  assert.ok(bundle.includes('.map(m=>`<option value="${esc(m)}" ${m===s.model?"selected":""} title="${esc(modelRatingSummary(s.provider,m))}">${esc(modelRatingOptionLabel(s.provider,m))}</option>`)'), "model options must mark the saved model as selected and show its rating");
});

test("a local dev key works for FreeAI only on the official HTTPS endpoint", async () => {
  const dev = { freeai: "dev-freeai-token" };
  const h = harness({ devKeys: dev });
  const answer = await request(h, "freeai", "");
  assert.equal(answer.text, "Connected");
  assert.equal(answer.activeProvider.provider, "freeai");
  assertCredential(h.calls[0].options.headers.Authorization, "Bearer dev-freeai-token");
  assert.equal(h.calls[0].url, FREEAI_ENDPOINT);
  assert.equal(h.providerStatus("freeai").state, "ready");
  await request(h, "freeai", "freeai-user-token");
  assertCredential(h.calls[1].options.headers.Authorization, "Bearer freeai-user-token");
  for (const endpoint of [
    "https://other.example/v1/chat/completions",
    "https://freeai.com.evil.example/v1/chat/completions",
    "http://freeai.com/api/v1/chat/completions",
    "https://freeai.com:8443/api/v1/chat/completions",
  ]) {
    const blocked = harness({ devKeys: dev });
    await assert.rejects(request(blocked, "freeai", "", { endpoint }), /FreeAI API key/);
    assert.equal(blocked.calls.length, 0, `dev key must not be sent to ${endpoint}`);
  }
});

test("a FreeAI dev key never becomes another provider's key", async () => {
  const h = harness({ devKeys: { freeai: "dev-freeai-token" } });
  await request(h, "requesty", "");
  assertCredential(h.calls[0].options.headers.Authorization, `Bearer ${h.bundled.requesty}`);
  const local = harness({ devKeys: { freeai: "dev-freeai-token" } });
  await local.callProvider({
    actionId: "ask", prompt: "Hello", context: {}, mode: "text",
    requestSettings: { ...local.state.settings, ...local.presets.compatible, provider: "compatible", endpoint: "https://freeai.com/api/v1/chat/completions" },
  });
  assertCredential(local.calls[0].options.headers.Authorization, undefined);
});

test("without a dev key FreeAI still needs the user's token", () => {
  const h = harness();
  assert.equal(h.providerStatus("freeai").state, "error");
  assert.match(h.providerStatus("freeai").label, /API key missing/);
});

test("saved non-www FreeAI endpoints migrate to www.freeai.com", () => {
  const legacy = "https://freeai.com/api/v1/chat/completions";
  const h = harness({ saved: { provider: "freeai", endpoint: legacy, model: FREEAI_DEFAULT_MODEL, providerConfigs: { freeai: { endpoint: legacy, model: FREEAI_DEFAULT_MODEL } } } });
  assert.equal(h.state.settings.endpoint, FREEAI_ENDPOINT);
  assert.equal(h.state.settings.providerConfigs.freeai.endpoint, FREEAI_ENDPOINT);
});

test("the old saved FreeAI default model migrates once to Beam", () => {
  const h = harness({
    saved: {
      provider: "requesty",
      endpoint: "https://router.requesty.ai/v1/chat/completions",
      model: "google/gemma-4-31b-it",
      providerConfigs: { freeai: { endpoint: FREEAI_ENDPOINT, model: "auto/chat:free" } },
    },
  });
  assert.equal(h.state.settings.model, "google/gemma-4-31b-it");
  assert.equal(h.state.settings.providerConfigs.freeai.model, FREEAI_DEFAULT_MODEL);
  const stored = JSON.parse(h.localStorage.getItem(STORE));
  assert.deepEqual(stored.providerConfigs.freeai, { endpoint: FREEAI_ENDPOINT, model: FREEAI_DEFAULT_MODEL });
  assert.equal(stored.freeAiFastDefaultMigrated, true);

  const active = harness({ saved: { provider: "freeai", endpoint: FREEAI_ENDPOINT, model: "auto/chat:free" } });
  assert.equal(active.state.settings.model, FREEAI_DEFAULT_MODEL);

  const chosen = harness({
    saved: {
      provider: "requesty",
      endpoint: "https://router.requesty.ai/v1/chat/completions",
      model: "google/gemma-4-31b-it",
      freeAiFastDefaultMigrated: true,
      providerConfigs: { freeai: { endpoint: FREEAI_ENDPOINT, model: "auto/chat:free" } },
    },
  });
  assert.equal(chosen.state.settings.providerConfigs.freeai.model, "auto/chat:free");
  const chosenActive = harness({ saved: { provider: "freeai", endpoint: FREEAI_ENDPOINT, model: "auto/chat:free", freeAiFastDefaultMigrated: true } });
  assert.equal(chosenActive.state.settings.model, "auto/chat:free");

  const custom = harness({ saved: { provider: "freeai", endpoint: FREEAI_ENDPOINT, model: "auto/coding:free", providerConfigs: { freeai: { endpoint: FREEAI_ENDPOINT, model: "auto/coding:free" } } } });
  assert.equal(custom.state.settings.model, "auto/coding:free");
  assert.equal(custom.state.settings.providerConfigs.freeai.model, "auto/coding:free");
});

test("on loopback, FreeAI uses the same-origin local dev proxy", async () => {
  const location = { protocol: "http:", hostname: "127.0.0.1", origin: "http://127.0.0.1:8100" };
  const proxyUrl = "http://127.0.0.1:8100/freeai-api/v1/chat/completions";
  const h = harness({ location, saved: { provider: "freeai", endpoint: FREEAI_ENDPOINT, model: "auto/chat:free" } });
  const answer = await request(h, "freeai", "", { model: "auto/coding:free" });
  assert.equal(answer.text, "Connected");
  assert.equal(h.calls[0].url, proxyUrl);
  assert.equal(h.calls[0].body.model, "auto/coding:free");
  assertCredential(h.calls[0].options.headers.Authorization, undefined);
  assertCredential(h.providerStatus("freeai").state, "ready");
  assert.match(h.providerStatus("freeai").label, /Local dev proxy/);
  await request(h, "freeai", "freeai-user-token");
  assert.equal(h.calls[1].url, proxyUrl);
  assertCredential(h.calls[1].options.headers.Authorization, "Bearer freeai-user-token");
  const custom = harness({ location });
  await assert.rejects(request(custom, "freeai", "", { endpoint: "https://other.example/v1/chat/completions" }), /FreeAI API key/);
  assert.equal(custom.calls.length, 0, "an edited custom endpoint must not use the proxy or a dev key");
  const published = harness({ location: { protocol: "https:", hostname: "jorzyrockz-crypto.github.io", origin: "https://jorzyrockz-crypto.github.io" } });
  await assert.rejects(request(published, "freeai", ""), /Enter your FreeAI API key/);
});
