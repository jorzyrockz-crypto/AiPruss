const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

// P53: a dialog taller than a phone screen must stay reachable. The overlay
// scrolls, the dialog fills the phone width, long dialogs scroll inside, wide
// column pairs stack, and the action row wraps into 44px touch targets.

const CSS = fs.readFileSync(path.join(__dirname, "..", "assets", "paperuss-docs.css"), "utf8");
const START = CSS.indexOf("P53 - PHONE FRAME FOR EVERY DIALOG");
const block = START > 0 ? CSS.slice(START) : "";

test("P53 block exists inside a phone width", () => {
  assert.ok(START > 0, "P53 block missing");
  assert.match(block, /@media \(max-width:640px\)\{/);
});

test("P53 lets the overlay scroll and clears the safe areas", () => {
  assert.match(block, /\.modal-overlay\{[\s\S]*?align-items:flex-start!important/);
  assert.match(block, /\.modal-overlay\{[\s\S]*?overflow-y:auto!important/);
  assert.match(block, /padding:calc\(8px \+ env\(safe-area-inset-top,0px\)\) 8px calc\(8px \+ env\(safe-area-inset-bottom,0px\)\)!important/);
});

test("P53 gives a dialog the phone width", () => {
  assert.match(block, /\.modal-overlay>\.modal:not\(\.paperuss-sites-modal\):not\(\.crop-modal\)\{[\s\S]*?max-width:100%!important/);
  assert.match(block, /\.modal-overlay>\.modal:not\(\.paperuss-sites-modal\):not\(\.crop-modal\)\{[\s\S]*?width:100%!important/);
});

test("P53 bounds tall dialogs by the visible screen", () => {
  const tall = block.slice(block.indexOf(".modal-overlay>.modal.recovery-modal"));
  assert.match(tall, /max-height:calc\(100dvh - 16px/);
  assert.match(tall, /overflow-y:auto!important/);
  assert.match(block, /\.modal-overlay>\.modal\.note-settings-modal,[\s\S]*?max-height:calc\(100dvh - 16px/);
});

test("P53 stacks a two-column dialog body", () => {
  assert.match(block, /\.modal \.pj-dialog-columns,[\s\S]*?grid-template-columns:1fr!important/);
  assert.match(block, /\.modal \.note-sync-row\{gap:8px!important\}/);
});

test("P53 wraps the action row into touch targets", () => {
  assert.match(block, /\.modal-overlay \.modal-actions\{[\s\S]*?flex-wrap:wrap!important/);
  assert.match(block, /\.modal-overlay \.modal-actions>\.btn\{[\s\S]*?min-height:44px!important/);
});

test("P53 stops text fields from zooming the page", () => {
  assert.match(block, /\.modal-overlay \.modal input:not\(\[type="checkbox"\]\)/);
  assert.match(block, /font-size:16px!important/);
});

test("P53 frames the inline styled embed dialog", () => {
  assert.match(block, /#embedModalOverlay>\.modal\{[\s\S]*?max-height:calc\(100dvh - 16px/);
  assert.match(block, /#embedModalOverlay>\.modal>div:nth-child\(2\)\{[\s\S]*?overflow-y:auto!important/);
});

test("P53b gives the task and project footers a touch target", () => {
  assert.match(block, /\.modal-overlay \.v47-foot,\s*\.modal-overlay \.v454-veins-modal-footer\{[\s\S]*?flex-wrap:wrap!important/);
  assert.match(block, /\.modal-overlay \.v47-foot \.btn,[\s\S]*?min-height:44px!important/);
});

test("P53 stacks dialog buttons on a very small phone", () => {
  const small = block.slice(block.indexOf("@media (max-width:380px)"));
  assert.match(small, /flex-direction:column-reverse!important/);
  assert.match(small, /flex:1 1 100%!important/);
});
