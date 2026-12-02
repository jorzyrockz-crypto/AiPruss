const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

// The app ships as a browser bundle rather than importable modules. Run the
// actual paste handler in isolation with its editor dependencies stubbed.
const bundle = fs.readFileSync(path.join(__dirname, "..", "assets", "bundle-10.js"), "utf8");
const start = bundle.indexOf("  function handlePrintSlotPaste(e, slot) {");
const end = bundle.indexOf("  function updateRibbonLabels()", start);
assert.ok(start >= 0 && end > start, "could not locate the Print-view paste handler");
const handlerSource = bundle.slice(start, end);

function makeHarness({ allBodySelected = false, plainShortcut = false, noteExists = true } = {}) {
  const calls = [];
  const note = noteExists ? { id: "note-1" } : null;
  let selection = allBodySelected;
  const context = {
    window: {},
    state2: { currentId: "note-1" },
    isPrintDocumentBodySelected() {
      calls.push(["selection", selection]);
      return selection;
    },
    clearPrintDocumentSelection(clearBrowser) {
      calls.push(["clearSelection", clearBrowser]);
      selection = false;
    },
    insertPlainClipboardText(event) {
      calls.push(["plainShortcut"]);
      if (!plainShortcut) return false;
      event.preventDefault();
      return true;
    },
    normalizeRichPaste(html, text) {
      calls.push(["normalizeRich", html, text]);
      return `rich:${html}`;
    },
    normalizePlainPaste(text) {
      calls.push(["normalizePlain", text]);
      return `plain:${text}`;
    },
    paperussXssClean(html) {
      calls.push(["sanitize", html]);
      return `clean:${html}`;
    },
    getNote(id) {
      calls.push(["getNote", id]);
      return note;
    },
    paperussModules: {
      require(name) {
        assert.equal(name, "editor.history");
        return { snapshot(id, force) { calls.push(["snapshot", id, force]); } };
      },
    },
    setDocumentBodyHtml(target, html) { calls.push(["setBody", target.id, html]); },
    renderDiscretePageContainers() { calls.push(["render"]); },
    save() { calls.push(["save"]); },
    insertNormalizedPaste(html) { calls.push(["insert", html]); },
    syncFromPageSlots(options) {
      calls.push(["sync", options.recompose, options.preserveSelection]);
    },
    insertImageFile(file) { calls.push(["insertImage", file]); },
  };
  vm.createContext(context);
  vm.runInContext(handlerSource, context, { filename: "bundle-10.js" });
  return { calls, context, slot: { id: "slot-1" } };
}

function makeEvent({ text = "", html = "", items = [] } = {}) {
  return {
    defaultPrevented: false,
    clipboardData: {
      items,
      getData(type) { return type === "text/html" ? html : type === "text/plain" ? text : ""; },
    },
    preventDefault() { this.defaultPrevented = true; },
  };
}

test("Print view inserts and syncs ordinary plain-text paste", () => {
  const h = makeHarness();
  const event = makeEvent({ text: "Hello from clipboard" });
  h.context.handlePrintSlotPaste(event, h.slot);
  assert.equal(event.defaultPrevented, true);
  assert.equal(h.context.window._paperussActivePrintSlot, h.slot);
  assert.deepEqual(h.calls, [
    ["selection", false], ["clearSelection", false], ["plainShortcut"],
    ["normalizePlain", "Hello from clipboard"], ["insert", "plain:Hello from clipboard"],
    ["sync", true, true],
  ]);
});

test("Print view prefers formatted clipboard content when available", () => {
  const h = makeHarness();
  const event = makeEvent({ text: "Hello", html: "<b>Hello</b>" });
  h.context.handlePrintSlotPaste(event, h.slot);
  assert.equal(event.defaultPrevented, true);
  assert.deepEqual(h.calls.slice(-3), [
    ["normalizeRich", "<b>Hello</b>", "Hello"], ["insert", "rich:<b>Hello</b>"],
    ["sync", true, true],
  ]);
});

test("pasting over the whole document captures selection before clearing it", () => {
  const h = makeHarness({ allBodySelected: true });
  const event = makeEvent({ text: "New text", html: "<b>New text</b>" });
  h.context.handlePrintSlotPaste(event, h.slot);
  assert.equal(event.defaultPrevented, true);
  assert.deepEqual(h.calls, [
    ["selection", true], ["clearSelection", false], ["plainShortcut"],
    ["normalizeRich", "<b>New text</b>", "New text"], ["getNote", "note-1"],
    ["snapshot", "note-1", true], ["sanitize", "rich:<b>New text</b>"],
    ["setBody", "note-1", "clean:rich:<b>New text</b>"], ["render"], ["save"],
    ["snapshot", "note-1", true],
  ]);
});

test("a missing note falls back to normal insertion", () => {
  const h = makeHarness({ allBodySelected: true, noteExists: false });
  const event = makeEvent({ text: "Fallback" });
  h.context.handlePrintSlotPaste(event, h.slot);
  assert.equal(event.defaultPrevented, true);
  assert.deepEqual(h.calls.slice(-3), [
    ["getNote", "note-1"], ["insert", "plain:Fallback"], ["sync", true, true],
  ]);
});

test("the plain-paste shortcut still uses its existing handler", () => {
  const h = makeHarness({ plainShortcut: true });
  const event = makeEvent({ text: "Unformatted" });
  h.context.handlePrintSlotPaste(event, h.slot);
  assert.equal(event.defaultPrevented, true);
  assert.deepEqual(h.calls, [
    ["selection", false], ["clearSelection", false], ["plainShortcut"], ["sync", true, true],
  ]);
});

test("image paste still inserts the clipboard file", () => {
  const h = makeHarness();
  const image = { name: "image.png" };
  const event = makeEvent({ items: [{ kind: "file", type: "image/png", getAsFile: () => image }] });
  h.context.handlePrintSlotPaste(event, h.slot);
  assert.equal(event.defaultPrevented, true);
  assert.deepEqual(h.calls.at(-1), ["insertImage", image]);
});

test("missing or unsupported clipboard data is not cancelled", () => {
  const h = makeHarness();
  const missing = { clipboardData: null, preventDefault() { throw new Error("unexpected cancellation"); } };
  h.context.handlePrintSlotPaste(missing, h.slot);
  assert.deepEqual(h.calls, []);
  const empty = makeEvent();
  h.context.handlePrintSlotPaste(empty, h.slot);
  assert.equal(empty.defaultPrevented, false);
  assert.equal(h.calls.some(([name]) => name === "insert" || name === "setBody"), false);
});
