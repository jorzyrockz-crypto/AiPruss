const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

const bundle = fs.readFileSync(path.join(__dirname, "..", "assets", "bundle-13.js"), "utf8");

function loadRetryHelper() {
  const start = bundle.indexOf("  function butterflaiRetryRequest(");
  const end = bundle.indexOf("  function closeButterflaiMessageMenus(", start);
  assert.ok(start >= 0 && end > start, "could not locate the conversation retry helper");
  const context = { ACTIONS: { summarize: { label: "Summarize" } } };
  vm.createContext(context);
  vm.runInContext(bundle.slice(start, end), context);
  return context.butterflaiRetryRequest;
}

function loadCopyHelper({ writeText, copyResult = false, copyThrows = false, smartResult } = {}) {
  const match = bundle.match(/  async function copyText\(text\)\{[\s\S]*?^  \}\r*\n/m);
  assert.ok(match, "could not locate the clipboard helper");
  let removed = false;
  let commandCalls = 0;
  const textArea = {
    style: {}, setAttribute() {}, focus() {}, select() {}, setSelectionRange() {},
    remove() { removed = true; },
  };
  const context = {
    navigator: { clipboard: writeText ? { writeText } : undefined },
    document: {
      createElement() { return textArea; },
      body: { appendChild() {} },
      execCommand(command) {
        assert.equal(command, "copy");
        commandCalls++;
        if (copyThrows) throw new Error("copy denied");
        return copyResult;
      },
    },
  };
  if (smartResult !== undefined) context.copyTextSmart = async () => smartResult;
  vm.createContext(context);
  vm.runInContext(match[0], context);
  return { copyText: context.copyText, get removed() { return removed; }, get commandCalls() { return commandCalls; } };
}

test("retry uses the prompt and conversation history for the selected response", () => {
  const retry = loadRetryHelper();
  const messages = [
    { id: "u1", role: "user", text: "First prompt" },
    { id: "a1", role: "assistant", text: "First answer" },
    { id: "u2", role: "user", text: "Second prompt" },
    { id: "a2", role: "assistant", text: "Second answer" },
  ];
  const first = retry(messages, "a1");
  assert.equal(first.actionId, "ask");
  assert.equal(first.prompt, "First prompt");
  assert.equal(first.options.historyMessages.length, 0);
  assert.equal(first.options.skipAutoApply, true);
  const second = retry(messages, "a2");
  assert.equal(second.prompt, "Second prompt");
  assert.deepEqual(Array.from(second.options.historyMessages, m => m.id), ["u1", "a1"]);
  assert.equal(messages.length, 4, "building a retry must not remove existing messages");
});

test("retry preserves the original action, custom instruction and attachments", () => {
  const retry = loadRetryHelper();
  const attachments = [{ name: "source.txt", textContent: "Source text" }];
  const messages = [
    { id: "u1", role: "user", text: "Summarize", image: "data:image/png;base64,test", attachments },
    { id: "a1", role: "assistant", result: { actionId: "summarize", request: { customPrompt: "Focus on risks" } } },
  ];
  const request = retry(messages, "a1");
  assert.equal(request.actionId, "summarize");
  assert.equal(request.prompt, "Focus on risks");
  assert.equal(request.options.displayPrompt, "Summarize");
  assert.equal(request.options.image, messages[0].image);
  assert.equal(request.options.attachments, attachments);
  assert.equal(request.options.skipAutoApply, true);
});

test("older action messages can retry without inventing an extra instruction", () => {
  const retry = loadRetryHelper();
  const request = retry([
    { role: "user", text: "Summarize" },
    { id: "a1", role: "assistant", result: { actionId: "summarize" } },
  ], "a1");
  assert.equal(request.actionId, "summarize");
  assert.equal(request.prompt, "");
});

test("retry refuses missing prompts and special commands that cannot be replayed", () => {
  const retry = loadRetryHelper();
  assert.equal(retry([{ id: "a1", role: "assistant" }], "a1"), null);
  assert.equal(retry([{ role: "user", text: "" }, { id: "a1", role: "assistant" }], "a1"), null);
  assert.equal(retry([{ role: "user", text: "/cite climate" }, { id: "a1", role: "assistant" }], "a1"), null);
  assert.equal(retry([{ role: "user", text: "Hello" }, { id: "a1", role: "assistant" }], "missing"), null);
});

test("copy uses the browser clipboard API when available", async () => {
  let written;
  const h = loadCopyHelper({ writeText: async text => { written = text; } });
  assert.equal(await h.copyText("Hello"), true);
  assert.equal(written, "Hello");
  assert.equal(h.commandCalls, 0);
});

test("a denied copy reports failure instead of claiming success", async () => {
  const h = loadCopyHelper({
    writeText: async () => { throw new Error("denied"); },
    copyResult: false,
    smartResult: true,
  });
  assert.equal(await h.copyText("Hello"), false);
  assert.equal(h.commandCalls, 1);
  assert.equal(h.removed, true);
});

test("the legacy copy fallback reports success and cleans up", async () => {
  const h = loadCopyHelper({ copyResult: true });
  assert.equal(await h.copyText("Hello"), true);
  assert.equal(h.removed, true);
});

test("the legacy copy fallback cleans up if the browser throws", async () => {
  const h = loadCopyHelper({ copyThrows: true });
  assert.equal(await h.copyText("Hello"), false);
  assert.equal(h.removed, true);
});

function loadResponseFileHelpers() {
  const start = bundle.indexOf("  function butterflaiResponseTitle(");
  const end = bundle.indexOf("  function closeButterflaiMessageMenus(", start);
  assert.ok(start >= 0 && end > start, "could not locate response filename helpers");
  const context = vm.createContext({});
  vm.runInContext(bundle.slice(start, end), context);
  return context;
}

test("response filenames use headings and remove unsafe path characters", () => {
  const h = loadResponseFileHelpers();
  assert.equal(h.butterflaiResponseTitle("Intro\n\n## Status: Q1 / Plan?\n\nDetails"), "Status: Q1 / Plan?");
  assert.equal(h.butterflaiResponseFilename("## Status: Q1 / Plan?"), "Status_Q1_Plan.md");
  assert.equal(h.butterflaiResponseFilename("# ../.."), "ButterflAI_Response.md");
  assert.equal(h.butterflaiResponseTitle("<h2><em>Hello</em> world</h2>"), "Hello world");
  assert.ok(h.butterflaiResponseFilename("# " + "a".repeat(200)).length <= 83);
});

test("legacy image and references commands are not retried as ordinary prompts", () => {
  const retry = loadRetryHelper();
  for (const text of ["/references", "/image a butterfly", "/cite climate"]) {
    assert.equal(retry([{ role: "user", text }, { id: "a", role: "assistant" }], "a"), null);
  }
  assert.equal(retry([{ role: "user", text: "Explain /cite to me" }, { id: "a", role: "assistant" }], "a").prompt, "Explain /cite to me");
});

function makeClassList() {
  const classes = new Set();
  return {
    add(...names) { names.forEach(name => classes.add(name)); },
    remove(...names) { names.forEach(name => classes.delete(name)); },
    contains(name) { return classes.has(name); },
    toggle(name, force) {
      const next = force === undefined ? !classes.has(name) : force;
      if (next) classes.add(name); else classes.delete(name);
      return next;
    },
  };
}

function makeMenuHarness({ top = 0, bottom = 300, right = 260, anchorTop = 200, anchorBottom = 230, anchorLeft = 210, menuHeight = 120 } = {}) {
  const start = bundle.indexOf("  function closeButterflaiMessageMenus(");
  const end = bundle.indexOf("  function ensureDrawer()", start);
  assert.ok(start >= 0 && end > start, "could not locate message-menu helpers");
  const context = vm.createContext({ document: {}, getComputedStyle: () => ({ visibility: "visible" }) });
  vm.runInContext(bundle.slice(start, end), context);
  const bar = { classList: makeClassList() };
  const message = { classList: makeClassList() };
  const wrap = { classList: makeClassList() };
  const menu = {
    style: { removeProperty(name) { if (name === "max-height") delete this.maxHeight; } },
    getBoundingClientRect() { return { height: menuHeight, right: anchorLeft + 160 }; },
  };
  const trigger = {
    attributes: {}, isConnected: true,
    setAttribute(name, value) { this.attributes[name] = value; },
    getBoundingClientRect() { return { top: anchorTop, bottom: anchorBottom }; },
    closest() { return wrap; },
    focus() { this.focused = true; },
  };
  wrap.querySelector = selector => selector === ".butterflai-more-trigger" ? trigger : menu;
  wrap.closest = selector => selector === ".butterflai-action-bar" ? bar : message;
  const scroller = { scrollTop: 37, scrollLeft: 0, getBoundingClientRect() { return { top, bottom, right }; } };
  const drawer = {
    contains() { return true; },
    querySelectorAll() { return wrap.classList.contains("open") ? [wrap] : []; },
    querySelector() { return scroller; },
  };
  return { context, bar, message, wrap, menu, trigger, scroller, drawer };
}

test("message menus flip above and align right when there is insufficient space", () => {
  const h = makeMenuHarness();
  h.context.toggleButterflaiMessageMenu(h.drawer, h.trigger);
  assert.equal(h.wrap.classList.contains("open"), true);
  assert.equal(h.wrap.classList.contains("opens-up"), true);
  assert.equal(h.wrap.classList.contains("align-right"), true);
  assert.equal(h.message.classList.contains("butterflai-menu-open"), true);
  assert.equal(h.bar.classList.contains("butterflai-menu-open"), true);
  assert.equal(h.trigger.attributes["aria-expanded"], "true");
  assert.equal(h.wrap._butterflaiMenuScrollTop, 37);
  h.context.closeButterflaiMessageMenus(h.drawer, true);
  assert.equal(h.wrap.classList.contains("open"), false);
  assert.equal(h.message.classList.contains("butterflai-menu-open"), false);
  assert.equal(h.bar.classList.contains("butterflai-menu-open"), false);
  assert.equal(h.trigger.attributes["aria-expanded"], "false");
  assert.equal(h.trigger.focused, true);
  assert.equal(h.wrap._butterflaiMenuScrollTop, undefined);
});

test("message menus become scrollable when neither side is tall enough", () => {
  const h = makeMenuHarness({ top: 100, bottom: 220, right: 500, anchorTop: 140, anchorBottom: 170, anchorLeft: 100, menuHeight: 100 });
  h.context.toggleButterflaiMessageMenu(h.drawer, h.trigger);
  assert.equal(h.wrap.classList.contains("opens-up"), false);
  assert.equal(h.menu.style.maxHeight, "46px");
  h.context.closeButterflaiMessageMenus(h.drawer);
  assert.equal(h.menu.style.maxHeight, undefined);
});

const editorBundle = fs.readFileSync(path.join(__dirname, "..", "assets", "bundle-10.js"), "utf8");

function makeInsertHarness({ layout = "print", phoneMobile = false, validSelection = true, noteExists = true, leafType = "richtext", loading = false } = {}) {
  const start = editorBundle.indexOf("  function paperussAiInsertResponseHtml(");
  const end = editorBundle.indexOf("  window._paperussAiApp =", start);
  assert.ok(start >= 0 && end > start, "could not locate the editor insertion adapter");
  const calls = [];
  const roots = [0, 1].map(index => ({
    index,
    contains(node) { return node?.root === this; },
    focus() { calls.push(["focus", index]); },
  }));
  const selectedNode = { root: validSelection ? roots[0] : {} };
  const selection = {
    rangeCount: 1,
    getRangeAt() { return { cloneRange() { return { commonAncestorContainer: selectedNode, collapse(end) { calls.push(["collapse", end]); } }; } }; },
    removeAllRanges() { calls.push(["clearSelection"]); },
    addRange(range) { calls.push(["addRange", range.commonAncestorContainer.root?.index]); },
  };
  const context = {
    state2: { currentId: "n1" },
    paperussAiWorkspaceLoading: () => loading,
    PAPERUSS_AI_LOADING_MESSAGE: "The workspace is still loading.",
    getNote() { return noteExists ? { id: "n1" } : null; },
    getActiveLeaf() { return { leafType }; },
    isFoliageLeaf(leaf) { return leaf.leafType === "slides"; },
    isPdfSmartLeaf(leaf) { return leaf.leafType === "pdf-form"; },
    sanitizeForStorage(html) { calls.push(["sanitize", html]); return `safe:${html}`; },
    getEditorLayout() { return layout; },
    // A phone in Mobile View empties #pagesContainer whatever the saved layout
    // says, so the adapter must ask the live surface question.
    isPaginatedPrintActive() { return layout === "print" && !phoneMobile; },
    paperussPhoneRevealAiInsert() {},
    bodyEl() { return roots[0]; },
    document: {
      querySelectorAll() { return roots; },
      createRange() { return {
        selectNodeContents(root) { this.commonAncestorContainer = { root }; calls.push(["selectEndOf", root.index]); },
        collapse(end) { calls.push(["collapse", end]); },
      }; },
    },
    window: { getSelection() { return selection; } },
    paperussModules: { require() { return { snapshot(id) { calls.push(["snapshot", id]); } }; } },
    insertHTMLAtCaret(html) { calls.push(["insert", html]); },
    save() { calls.push(["save"]); },
  };
  vm.createContext(context);
  vm.runInContext(editorBundle.slice(start, end), context);
  return { context, calls };
}

test("response insert uses the active Print slot, sanitizes content, and preserves selection", () => {
  const h = makeInsertHarness();
  const result = h.context.paperussAiInsertResponseHtml("<p>Answer</p>");
  assert.equal(result.ok, true);
  assert.deepEqual(h.calls, [
    ["sanitize", "<p>Answer</p>"], ["collapse", false], ["focus", 0],
    ["clearSelection"], ["addRange", 0], ["snapshot", "n1"],
    ["insert", "safe:<p>Answer</p>"], ["save"], ["snapshot", "n1"],
  ]);
});

test("response insert falls back to the end of the last Print page", () => {
  const h = makeInsertHarness({ validSelection: false });
  assert.equal(h.context.paperussAiInsertResponseHtml("text").ok, true);
  assert.ok(h.calls.some(call => call[0] === "selectEndOf" && call[1] === 1));
  assert.ok(h.calls.some(call => call[0] === "focus" && call[1] === 1));
});

test("a phone inserts into the flow body instead of an emptied page slot", () => {
  const h = makeInsertHarness({ layout: "print", phoneMobile: true });
  const result = h.context.paperussAiInsertResponseHtml("<p>Answer</p>");
  assert.equal(result.ok, true);
  assert.ok(h.calls.some(call => call[0] === "focus" && call[1] === 0));
  assert.ok(!h.calls.some(call => call[0] === "selectEndOf"), "no page slot to target on a phone");
  assert.ok(h.calls.some(call => call[0] === "insert" && call[1] === "safe:<p>Answer</p>"));
});

test("response insert reports unsupported or missing documents without editing", () => {
  for (const options of [{ noteExists: false }, { leafType: "pdf-form" }, { leafType: "slides" }]) {
    const h = makeInsertHarness(options);
    assert.equal(h.context.paperussAiInsertResponseHtml("text").ok, false);
    assert.equal(h.calls.length, 0);
  }
});

function makeSlideInsertHarness({ max = 2, existing = 1, loading = false } = {}) {
  const start = editorBundle.indexOf("  function foliageAiInsertText(");
  const end = editorBundle.indexOf("  function foliageAiSetNotes(", start);
  assert.ok(start >= 0 && end > start, "could not locate the Foliage insertion adapter");
  const slide = { elements: Array.from({ length: existing }, (_, i) => ({ id: `old${i}`, content: "existing" })) };
  const current = { slide, deck: { theme: { bodyColor: "#123456" } } };
  const calls = [];
  const context = {
    FOLIAGE_MAX_ELEMENTS: max,
    paperussAiWorkspaceLoading: () => loading,
    PAPERUSS_AI_LOADING_MESSAGE: "The workspace is still loading.",
    foliageCurrent: () => current,
    foliageHistoryCapture: () => "before",
    normalizeFoliageElement: model => ({ ...model, id: "new" }),
    foliageAiFinish(cur, before, label, options) { calls.push({ cur, before, label, options }); },
  };
  vm.createContext(context);
  vm.runInContext(editorBundle.slice(start, end), context);
  return { context, slide, calls };
}

test("slide insertion adds a new wrapped text box without replacing existing elements", () => {
  const h = makeSlideInsertHarness();
  assert.equal(h.context.foliageAiInsertText("A new answer").ok, true);
  assert.equal(h.slide.elements.length, 2);
  assert.equal(h.slide.elements[0].content, "existing");
  assert.equal(h.slide.elements[1].content, "A new answer");
  assert.equal(h.slide.elements[1].style.wrap, true);
  assert.equal(h.calls.length, 1);
});

test("slide insertion reports length and element limits without truncating", () => {
  const tooLong = makeSlideInsertHarness();
  assert.equal(tooLong.context.foliageAiInsertText("x".repeat(12001)).ok, false);
  assert.equal(tooLong.slide.elements.length, 1);
  const full = makeSlideInsertHarness({ max: 1 });
  assert.equal(full.context.foliageAiInsertText("new").ok, false);
  assert.equal(full.slide.elements.length, 1);
});

function makeResponseFoliageHarness({ slides, sections = [], skipped = [], unsupportedImage = false, empty = false, loading = false } = {}) {
  const start = editorBundle.indexOf("  function paperussAiCreateFoliageFromResponse(");
  const end = editorBundle.indexOf("  window._paperussAiApp =", start);
  assert.ok(start >= 0 && end > start, "could not locate the response-to-Foliage adapter");
  const note = { id: "n1", leaves: [{ id: "source" }] };
  const calls = [];
  const plan = { slides: slides || [{ title: "Slide title", items: [{ text: "Slide body" }] }], sections, skipped };
  const context = {
    state2: { currentId: note.id }, FOLIAGE_MAX_SLIDES: 100, FOLIAGE_MODEL_VERSION: 1,
    paperussAiWorkspaceLoading: () => loading,
    PAPERUSS_AI_LOADING_MESSAGE: "The workspace is still loading.",
    sanitizeForStorage(html) { calls.push(["sanitize", html]); return "safe html"; },
    DOMParser: class {
      parseFromString(html) {
        assert.equal(html, "safe html");
        return {
          body: { textContent: empty ? "" : "Slide body", innerHTML: "safe html" },
          querySelector(selector) { return selector === "img:not([data-media-id])" && unsupportedImage ? {} : null; },
          querySelectorAll() { return []; },
        };
      }
    },
    foliageBuildSlidesFromHtml(html, options) {
      calls.push(["plan", html, options.fallbackTitle, options.composition]);
      return plan;
    },
    getNote(id) { return id === note.id ? note : null; },
    createNote() { calls.push(["createNote"]); return null; },
    createFoliage(id, title) {
      calls.push(["createFoliage", id, title]);
      const leaf = { id: "deck", slideDeck: { theme: { accent: "green" } } };
      note.leaves.push(leaf);
      // The real creator can return a stale object after it renders the Note.
      return { ...leaf };
    },
    ensureLeaves(n) { return n.leaves; },
    normalizeFoliageTheme(theme) { return theme; },
    foliageMakeGeneratedSlide(slide) { return { id: `s${plan.slides.indexOf(slide)}`, title: slide.title }; },
    normalizeFoliageDeck(deck) { return deck; },
    syncActiveLeafProjection(n) { calls.push(["sync", n.id]); },
    foliageUiState: { selectedSlideByLeaf: new Map() },
    save() { calls.push(["save"]); }, renderAll() { calls.push(["render"]); },
    requestAnimationFrame() {},
  };
  vm.createContext(context);
  vm.runInContext(editorBundle.slice(start, end), context);
  return { context, note, calls };
}

test("response conversion uses the native Foliage planner and preserves the source Leaf", () => {
  const h = makeResponseFoliageHarness({
    slides: [
      { title: "Overview", items: [{ text: "First section" }] },
      { title: "Details", items: [{ text: "Second section" }] },
    ],
  });
  const result = h.context.paperussAiCreateFoliageFromResponse("Field Notes", "<h1>Field Notes</h1>");
  assert.equal(result.ok, true);
  assert.equal(result.count, 2);
  assert.deepEqual(h.calls.slice(0, 3), [
    ["sanitize", "<h1>Field Notes</h1>"],
    ["plan", "safe html", "Field Notes", "faithful"],
    ["createFoliage", "n1", "Field Notes"],
  ]);
  assert.equal(h.note.leaves[0].id, "source");
  assert.equal(h.note.activeLeafId, "deck");
  assert.equal(h.note.leaves[1].slideDeck.slides[1].title, "Details");
  assert.equal(h.context.foliageUiState.selectedSlideByLeaf.get("deck"), "s0");
  assert.ok(h.calls.some(call => call[0] === "save"));
});

test("response conversion keeps heading-only outline sections in order", () => {
  const h = makeResponseFoliageHarness({
    sections: [{ headingText: "Portfolio" }, { headingText: "Section A" }, { headingText: "Section B" }],
    slides: [{ title: "Portfolio", sectionIndex: -1 }, { title: "Portfolio", sectionIndex: 0 }],
  });
  const result = h.context.paperussAiCreateFoliageFromResponse("Portfolio", "<h1>Portfolio</h1>");
  assert.equal(result.ok, true);
  assert.deepEqual(Array.from(h.note.leaves[1].slideDeck.slides, slide => slide.title),
    ["Portfolio", "Portfolio", "Section A", "Section B"]);
});

test("response conversion rejects oversized or empty decks before changing Notes", () => {
  const oversizedPlans = [
    Array.from({ length: 101 }, () => ({ title: "Slide", items: [] })),
    [{ title: "Slide", items: [{ text: "x".repeat(12001) }] }],
    [{ kind: "statement", title: "Slide", items: [{ text: "x".repeat(6001) }, { text: "y".repeat(6001) }] }],
  ];
  for (const slides of oversizedPlans) {
    const h = makeResponseFoliageHarness({ slides });
    assert.equal(h.context.paperussAiCreateFoliageFromResponse("Title", "content").ok, false);
    assert.equal(h.note.leaves.length, 1);
    assert.ok(!h.calls.some(call => call[0] === "createFoliage"));
  }
  const empty = makeResponseFoliageHarness({ empty: true });
  assert.equal(empty.context.paperussAiCreateFoliageFromResponse("Title", "").ok, false);
  assert.equal(empty.note.leaves.length, 1);
});

test("response conversion reports media the Foliage planner cannot include", () => {
  for (const options of [{ skipped: ["widget"] }, { unsupportedImage: true }]) {
    const h = makeResponseFoliageHarness(options);
    const result = h.context.paperussAiCreateFoliageFromResponse("Title", "content");
    assert.equal(result.ok, true);
    assert.equal(result.skipped, true);
  }
});

function loadRetryCancellationHelpers() {
  const start = bundle.indexOf("  function butterflaiAbortError(");
  const end = bundle.indexOf("  // Re-run the prompt associated", start);
  assert.ok(start >= 0 && end > start, "could not locate retry cancellation helpers");
  const context = vm.createContext({ DOMException });
  vm.runInContext(bundle.slice(start, end), context);
  return context;
}

test("stopping a retry releases a pending provider without accepting its late result", async () => {
  const h = loadRetryCancellationHelpers();
  const controller = new AbortController();
  let finish;
  const provider = new Promise(resolve => { finish = resolve; });
  const result = h.butterflaiWaitForRetry(provider, controller.signal);
  controller.abort();
  await assert.rejects(result, err => err.name === "AbortError");
  finish("late response");
  assert.equal(await h.butterflaiWaitForRetry(Promise.resolve("normal"), null), "normal");
});

test("an already stopped retry also handles a later provider rejection", async () => {
  const h = loadRetryCancellationHelpers();
  const controller = new AbortController();
  controller.abort();
  const result = h.butterflaiWaitForRetry(Promise.reject(new Error("late failure")), controller.signal);
  await assert.rejects(result, err => err.name === "AbortError");
});

test("other AI actions cannot interrupt a retry in progress", async () => {
  const start = bundle.indexOf("  async function runAction(");
  const end = bundle.indexOf("  function addMessage(", start);
  assert.ok(start >= 0 && end > start, "could not locate the AI action runner");
  const ownSignal = {};
  let warnings = 0;
  let promptChecks = 0;
  const context = vm.createContext({
    state: { _butterflaiRetryPending: { signal: ownSignal } },
    butterflaiRetryInProgress() { warnings++; },
    responseMode() { return "text"; },
    requestPrompt() { promptChecks++; return ""; },
  });
  vm.runInContext(bundle.slice(start, end), context);
  await context.runAction("ask", "Another action");
  assert.equal(warnings, 1);
  assert.equal(promptChecks, 0);
  await context.runAction("ask", "", { _butterflaiRetrySignal: ownSignal });
  assert.equal(warnings, 1);
  assert.equal(promptChecks, 1);
});

test("conversation tooltips are layered above the AI drawer", () => {
  const css = fs.readFileSync(path.join(__dirname, "..", "assets", "paperuss-docs.css"), "utf8");
  const drawer = [...css.matchAll(/\.paperuss-ai-drawer\s*\{[^}]*?z-index:\s*(\d+)/g)].at(-1);
  const tooltip = css.match(/body\.paperuss-ai-open\s+#paperussTooltip\s*\{[^}]*?z-index:\s*(\d+)/);
  assert.ok(drawer && tooltip, "drawer and conversation tooltip need explicit stacking levels");
  assert.ok(Number(tooltip[1]) > Number(drawer[1]), "the tooltip must be above the drawer");
});

test("response toolbar controls expose accessible names and menu semantics", () => {
  const start = bundle.indexOf('    const actionBar = `<div class="butterflai-action-bar"');
  const end = bundle.indexOf("    </div>`;", start);
  assert.ok(start >= 0 && end > start, "could not locate response action markup");
  const markup = bundle.slice(start, end);
  for (const name of ["Copy response", "Insert into Slide or Doc", "Regenerate response", "More actions"]) {
    assert.ok(markup.includes(`aria-label="${name}"`), `missing accessible name ${name}`);
  }
  assert.match(markup, /aria-haspopup="menu"\s+aria-expanded="false"/);
  assert.match(markup, /role="menu"/);
  // Every row of the More menu is a menuitem, including Create Note.
  const rows = (markup.match(/class="butterflai-dropdown-item[^"]*"/g) || []).length;
  const items = (markup.match(/role="menuitem"/g) || []).length;
  assert.equal(rows, 5);
  assert.equal(items, rows, "every menu row needs the menuitem role");
});


test("workspace readiness rejects actions during boot or lazy Note hydration", () => {
  const start = editorBundle.indexOf("  function paperussAiWorkspaceLoading(");
  const end = editorBundle.indexOf("  function paperussAiStrip(", start);
  assert.ok(start >= 0 && end > start, "could not locate the workspace readiness helper");
  const note = { __paperussLazy: false };
  const context = vm.createContext({
    v4563BootState: { coreReady: false }, state2: { currentId: "n1" },
    getNote: () => note, paperussIsLazyNote: n => n?.__paperussLazy === true,
  });
  vm.runInContext(editorBundle.slice(start, end), context);
  assert.equal(context.paperussAiWorkspaceLoading(), true);
  context.v4563BootState.coreReady = true;
  assert.equal(context.paperussAiWorkspaceLoading(), false);
  note.__paperussLazy = true;
  assert.equal(context.paperussAiWorkspaceLoading(), true);
});

test("response writes wait for the workspace instead of changing a lazy Note", () => {
  const insert = makeInsertHarness({ loading: true });
  assert.equal(insert.context.paperussAiInsertResponseHtml("content").ok, false);
  assert.equal(insert.calls.length, 0);
  const slide = makeSlideInsertHarness({ loading: true });
  assert.equal(slide.context.foliageAiInsertText("content").ok, false);
  assert.equal(slide.slide.elements.length, 1);
  assert.equal(slide.calls.length, 0);
  const deck = makeResponseFoliageHarness({ loading: true });
  assert.equal(deck.context.paperussAiCreateFoliageFromResponse("Title", "content").ok, false);
  assert.equal(deck.note.leaves.length, 1);
  assert.equal(deck.calls.length, 0);
});
