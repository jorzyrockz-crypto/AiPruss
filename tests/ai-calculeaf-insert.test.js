const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

// AI action-card "Insert Table into Note" wiring.
//
// The :::calculeaf/:::table card renders its primary button with
// data-insert-calculeaf carrying the full table HTML, but for a long time
// nothing consumed the attribute - the button was decorative. This suite
// pins the handler: it must route the table through the canonical
// applyInsert seam the message-level insert button uses, reuse the house
// notify voice, and re-hydrate CalcuLeaf so the inserted table goes live.

const bundle = fs.readFileSync(path.join(__dirname, "..", "assets", "bundle-13.js"), "utf8");

function loadHandler() {
  const start = bundle.indexOf('const insertCalculeafBtn = e.target.closest("[data-insert-calculeaf]");');
  assert.ok(start > 0, "the insert-calculeaf handler must exist");
  const end = bundle.indexOf("const repImgBtn", start);
  assert.ok(end > start, "handler must sit directly before the replace-image handler");
  const sliced = bundle.slice(start, end);
  const context = {};
  vm.createContext(context);
  vm.runInContext(
    "function handler(e, notify, applyInsert, window, requestAnimationFrame) {\n" + sliced + "\n}",
    context
  );
  return context.handler;
}

function run({ html, applyImpl = () => ({ ok: true, message: "Custom inserted!" }) }) {
  const calls = [];
  const notes = [];
  const fakeBtn = { dataset: { insertCalculeaf: html === undefined ? undefined : html } };
  const seq = [];
  const e = {
    target: { closest: (sel) => (sel === "[data-insert-calculeaf]" ? fakeBtn : null) },
    stopPropagation: () => seq.push("stop"),
  };
  const applyInsert = (arg) => { calls.push(arg); seq.push("apply"); return applyImpl(arg); };
  const win = { refreshCalcuLeaf: () => seq.push("hydrate") };
  const raf = (fn) => { seq.push("raf"); fn(); };
  loadHandler()(e, (msg, isError) => notes.push({ msg, isError: !!isError }), applyInsert, win, raf);
  return { calls, notes, seq };
}

const TABLE = '<div class="paperuss-ai-table-wrap calculeaf-wrapper"><table><tbody><tr><td>x</td></tr></tbody></table></div>';

// ------------------------------------------------------- the happy path ---

test("a table card payload inserts through the canonical applyInsert seam", () => {
  const { calls, notes, seq } = run({ html: TABLE });
  assert.equal(calls.length, 1, "applyInsert must be called exactly once");
  // field-wise compare: the object is built inside the vm context, where
  // strict deepEqual would fail on cross-realm prototype identity
  assert.deepEqual(Object.keys(calls[0]), ["html"]);
  assert.equal(calls[0].html, TABLE, "the full table HTML must pass through untouched");
  assert.equal(seq[0], "stop", "stopPropagation must run before anything else");
  assert.deepEqual(notes, [{ msg: "Custom inserted!", isError: false }], "the seam's message wins");
  assert.deepEqual(seq, ["stop", "apply", "raf", "hydrate"], "CalcuLeaf hydration must follow a successful insert");
});

test("without a seam message the house success voice is used", () => {
  const { notes } = run({ html: TABLE, applyImpl: () => ({ ok: true }) });
  assert.deepEqual(notes, [{ msg: "\u2713 Inserted table into note", isError: false }]);
});

test("the hydration call is guarded so a missing engine never throws", () => {
  const notes = [];
  const win = {}; // no refreshCalcuLeaf
  const fakeBtn = { dataset: { insertCalculeaf: TABLE } };
  loadHandler()(
    { target: { closest: () => fakeBtn }, stopPropagation: () => {} },
    (msg, isError) => notes.push({ msg, isError: !!isError }),
    () => ({ ok: true }),
    win,
    (fn) => fn()
  );
  assert.deepEqual(notes, [{ msg: "\u2713 Inserted table into note", isError: false }]);
});

// ------------------------------------------------------ the failure modes ---

test("a refused insert reports the seam's message and hydrates nothing", () => {
  const seq = [];
  const fakeBtn = { dataset: { insertCalculeaf: TABLE } };
  const e = { target: { closest: () => fakeBtn }, stopPropagation: () => seq.push("stop") };
  const notes = [];
  loadHandler()(
    e,
    (msg, isError) => notes.push({ msg, isError: !!isError }),
    () => { seq.push("apply"); return { ok: false, message: "The document editor is unavailable." }; },
    { refreshCalcuLeaf: () => seq.push("hydrate") },
    () => seq.push("raf")
  );
  assert.deepEqual(notes, [{ msg: "The document editor is unavailable.", isError: true }]);
  assert.deepEqual(seq, ["stop", "apply"], "no rAF and no hydration after a refusal");
});

test("an empty seam result falls back to the Could-not-insert voice", () => {
  const { notes, seq } = run({ html: TABLE, applyImpl: () => undefined });
  assert.deepEqual(notes, [{ msg: "Could not insert table into note", isError: true }]);
  assert.ok(!seq.includes("raf"), "nothing is hydrated when nothing was inserted");
});

test("a throwing seam is caught, not thrown into the drawer", () => {
  const { notes } = run({ html: TABLE, applyImpl: () => { throw new Error("boom"); } });
  assert.deepEqual(notes, [{ msg: "Could not insert table into note: boom", isError: true }]);
});

test("an empty payload saves nothing and says so in the house voice", () => {
  const { calls, notes } = run({ html: "   " });
  assert.equal(calls.length, 0, "applyInsert must not run without a table");
  assert.deepEqual(notes, [{ msg: "No content found to insert", isError: true }]);
});

// ------------------------------------------------ static wiring guarantees ---

test("exactly one consumer owns the attribute and the renderer stays", () => {
  assert.equal(
    bundle.split('closest("[data-insert-calculeaf]")').length - 1, 1,
    "the attribute must have exactly one click consumer"
  );
  assert.equal(
    bundle.split('data-insert-calculeaf="').length - 1, 1,
    "the CalcuLeaf card must keep rendering the button"
  );
  assert.ok(bundle.includes('replyCardBtn("Insert Table into Note", "plus-square"'), "the card label must stay");
  // the sibling :::leaf wiring from PR #26 is untouched
  assert.equal(
    bundle.split('closest("[data-create-single-leaf]")').length - 1, 1,
    "the create-single-leaf consumer must still be the only one"
  );
});

test("the handler reuses the house seams and voices", () => {
  const start = bundle.indexOf('const insertCalculeafBtn');
  const body = bundle.slice(start, bundle.indexOf("const repImgBtn", start));
  assert.ok(body.includes("applyInsert({ html: tableHtml })"), "must go through applyInsert");
  assert.ok(body.includes('typeof window.refreshCalcuLeaf === "function"'), "hydration must be guarded");
  assert.ok(body.includes('notify("No content found to insert", true)'), "the empty-payload voice must be the house one");
  assert.ok(body.includes('notify(res?.message || "Could not insert table into note", true)'));
});
