const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

// AI action-card "Create Leaf Note" wiring.
//
// The :::leaf{...}:::, CalcuLeaf and abstract cards all render their primary
// button with data-create-single-leaf, but for a long time nothing consumed
// the attribute - the buttons were decorative. This suite pins the handler:
// it must parse the card payload, run the content through the house
// markdown/HTML converter, and create the note through the canonical
// _paperussAiApp.createResponseNote flow, with the existing notify voice.

const bundle = fs.readFileSync(path.join(__dirname, "..", "assets", "bundle-13.js"), "utf8");

function loadHandler() {
  const start = bundle.indexOf('const createSingleLeafBtn = e.target.closest("[data-create-single-leaf]");');
  assert.ok(start > 0, "the create-single-leaf handler must exist");
  const end = bundle.indexOf("const repImgBtn", start);
  assert.ok(end > start, "handler must sit directly before the replace-image handler");
  const sliced = bundle.slice(start, end);
  const context = {};
  vm.createContext(context);
  vm.runInContext(
    "function handler(e, notify, butterflaiResponseHtml, window) {\n" + sliced + "\n}",
    context
  );
  return context.handler;
}

function run({ payload, converter = (x) => "<converted:" + x + ">", creatorReturns = { id: "n1" }, withCreator = true }) {
  const calls = [];
  const events = [];
  const notes = [];
  const fakeBtn = { dataset: { createSingleLeaf: payload === undefined ? undefined : payload } };
  const e = {
    target: { closest: (sel) => (sel === "[data-create-single-leaf]" ? fakeBtn : null) },
    stopPropagation() { events.push("stopPropagation"); },
  };
  const win = withCreator
    ? { _paperussAiApp: { createResponseNote: (title, html) => { calls.push({ title, html }); return creatorReturns; } } }
    : {};
  const handler = loadHandler();
  handler(e, (msg, isError) => notes.push({ msg, isError: !!isError }), converter, win);
  return { calls, notes, events };
}

// ------------------------------------------------------- the happy path ---

test("a leaf card payload creates a note through the canonical flow", () => {
  const payload = JSON.stringify({ title: "Leaf 1: Introduction", content: "# Intro\n\nBody text" });
  const { calls, notes } = run({ payload });
  assert.equal(calls.length, 1, "createResponseNote must be called exactly once");
  assert.equal(calls[0].title, "Leaf 1: Introduction");
  assert.equal(calls[0].html, "<converted:# Intro\n\nBody text>", "content must pass through butterflaiResponseHtml");
  assert.deepEqual(notes, [{ msg: "\u2713 Created new Leaf Note", isError: false }]);
});

test("HTML card content is handed to the converter untouched", () => {
  const payload = JSON.stringify({ title: "Table Leaf", content: "<table><tr><td>x</td></tr></table>" });
  const { calls } = run({ payload });
  assert.equal(calls[0].html, "<converted:<table><tr><td>x</td></tr></table>>");
});

test("a missing title falls back to the card's own New Leaf Note label", () => {
  const { calls } = run({ payload: JSON.stringify({ content: "just body" }) });
  assert.equal(calls[0].title, "New Leaf Note");
});

test("the button click never leaks to the message handlers", () => {
  const payload = JSON.stringify({ title: "T", content: "c" });
  const seq = [];
  const fakeBtn = { dataset: { createSingleLeaf: payload } };
  const win = { _paperussAiApp: { createResponseNote: () => seq.push("create") } };
  loadHandler()(
    { target: { closest: (sel) => (sel === "[data-create-single-leaf]" ? fakeBtn : null) }, stopPropagation: () => seq.push("stop") },
    () => {}, (x) => x, win
  );
  assert.deepEqual(seq, ["stop", "create"], "stopPropagation must run before creation");
});

// ------------------------------------------------------ the failure modes ---

test("empty card content saves nothing and says so in the house voice", () => {
  const { calls, notes } = run({ payload: JSON.stringify({ title: "Empty", content: "   " }) });
  assert.equal(calls.length, 0, "no note may be created without content");
  assert.deepEqual(notes, [{ msg: "No content found to save", isError: true }]);
});

test("malformed card JSON is caught, not thrown into the drawer", () => {
  const { calls, notes } = run({ payload: "{not-json" });
  assert.equal(calls.length, 0);
  assert.equal(notes.length, 1);
  assert.equal(notes[0].isError, true);
  assert.match(notes[0].msg, /^Could not create a new Note: /);
});

test("a null parse result degrades to the empty-content path", () => {
  const { calls, notes } = run({ payload: "null" });
  assert.equal(calls.length, 0);
  assert.deepEqual(notes, [{ msg: "No content found to save", isError: true }]);
});

test("a missing creator fails loudly with the existing Could-not-create voice", () => {
  const payload = JSON.stringify({ title: "T", content: "c" });
  const { calls, notes } = run({ payload, withCreator: false });
  assert.equal(calls.length, 0);
  assert.deepEqual(notes, [{ msg: "Could not create a new Note", isError: true }]);
});

test("a creator that returns nothing is reported, not celebrated", () => {
  const payload = JSON.stringify({ title: "T", content: "c" });
  const { notes } = run({ payload, creatorReturns: null });
  assert.deepEqual(notes, [{ msg: "Could not create a new Note", isError: true }]);
});

// ------------------------------------------------ static wiring guarantees ---

test("exactly one consumer owns the attribute and every renderer stays", () => {
  assert.equal(
    bundle.split('closest("[data-create-single-leaf]")').length - 1, 1,
    "the attribute must have exactly one click consumer"
  );
  assert.equal(
    bundle.split('data-create-single-leaf=').length - 1, 5,
    "the leaf, CalcuLeaf, abstract, project and workflow cards must all keep rendering the button"
  );
  // the :::leaf parser and the button label are untouched
  assert.ok(bundle.includes(":::leaf\\s*("), "the :::leaf card parser must stay");
  assert.ok(bundle.includes('replyCardBtn("Create Leaf Note", "file-plus-2"'), "the primary card label must stay");
});

test("the handler routes through the same canonical note flow as save-leaf", () => {
  const start = bundle.indexOf('const createSingleLeafBtn');
  const sliced = bundle.slice(start, bundle.indexOf("const repImgBtn", start));
  // same creator seam and same converter the message-level handlers use
  assert.ok(sliced.includes("window._paperussAiApp?.createResponseNote"));
  assert.ok(sliced.includes("butterflaiResponseHtml(content)"));
  assert.ok(sliced.includes('notify("Could not create a new Note", true)'));
});
