const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

// P54: the Calendar event dialog and the Project dialog kept a two-column form
// on a phone. The grid track still grew to the widest field, so the right
// column ran off the screen. Both are phone sheets now: a fixed head, a
// scrolling body, a fixed foot, one column, and rows that wrap.

const CSS = fs.readFileSync(path.join(__dirname, "..", "assets", "paperuss-docs.css"), "utf8");
const START = CSS.indexOf("P54 - EVENT AND PROJECT DIALOGS AS PHONE SHEETS");
const block = START > 0 ? CSS.slice(START) : "";

test("P54 block exists inside a phone width", () => {
  assert.ok(START > 0, "P54 block missing");
  assert.match(block, /@media \(max-width:640px\)\{/);
});

test("P54 caps both sheets to the visible screen", () => {
  assert.match(block, /\.modal-overlay>\.modal\.v445-event-editor-modal:not\(\.is-dragging\)/);
  assert.match(block, /\.modal-overlay>\.modal\.pj-project-dialog:not\(\.is-dragging\)/);
  assert.match(block, /max-height:calc\(100dvh - 16px - env\(safe-area-inset-top,0px\) - env\(safe-area-inset-bottom,0px\)\)!important/);
  assert.match(block, /flex-direction:column!important/);
});

test("P54 makes the body the only scrolling part", () => {
  assert.match(block, /\.modal\.v445-event-editor-modal>\.v445-eem-body-columns,[\s\S]*?\.modal\.pj-project-dialog>\.pj-dialog-columns\{[\s\S]*?flex:1 1 auto!important/);
  assert.match(block, /overflow-y:auto!important/);
});

test("P54 gives the grid a track that can shrink", () => {
  const body = block.slice(block.indexOf(".modal.v445-event-editor-modal>.v445-eem-body-columns"));
  assert.match(body, /grid-template-columns:minmax\(0,1fr\)!important/);
  assert.match(block, /\.modal\.v445-event-editor-modal \.v445-eem-grid-2\{[\s\S]*?grid-template-columns:minmax\(0,1fr\)!important/);
  assert.match(block, /\.modal\.pj-project-dialog \.v47-grid\{[\s\S]*?grid-template-columns:minmax\(0,1fr\)!important/);
});

test("P54 wraps the long button rows instead of clipping them", () => {
  assert.match(block, /\.v445-eem-att-empty-row\{flex-wrap:wrap!important\}/);
  assert.match(block, /\.v445-eem-choose-leaf-btn,[\s\S]*?flex:1 1 100%!important/);
  assert.match(block, /\.pj-team-add-row\{flex-wrap:wrap!important\}/);
  assert.match(block, /\.pj-member-select\{[\s\S]*?flex:1 1 100%!important/);
});

test("P54 keeps the footer on screen with 46px buttons", () => {
  assert.match(block, /\.modal\.v445-event-editor-modal \.v445-eem-footer,[\s\S]*?\.modal\.pj-project-dialog \.v47-foot\{[\s\S]*?flex:0 0 auto!important/);
  assert.match(block, /\.modal\.v445-event-editor-modal \.v445-eem-footer \.btn,[\s\S]*?min-height:46px!important/);
});

test("P54 hides the ButterflAI ball while a dialog is open", () => {
  assert.match(block, /body\.paperuss-modal-open \.butterflai-flight-body\{[\s\S]*?visibility:hidden!important/);
});
