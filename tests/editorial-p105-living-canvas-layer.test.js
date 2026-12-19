const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

// P105 - the living canvas sits on the editor desk, behind page sheets and UI
// chrome, and hides in views without the document desk.

const ROOT = path.join(__dirname, "..");
const CSS = fs.readFileSync(path.join(ROOT, "assets", "paperuss-docs.css"), "latin1");
const BUNDLE = fs.readFileSync(path.join(ROOT, "assets", "bundle-10.js"), "latin1");

function block() {
  const at = CSS.indexOf("/* P105 - LIVING CANVAS BEHIND THE DESK");
  assert.ok(at > 0, "missing the P105 block");
  const end = CSS.indexOf("/* END P105 */", at);
  assert.ok(end > at, "missing the P105 end marker");
  return CSS.slice(at, end);
}

test("P105 puts the living canvas behind the desk page sheets and UI", () => {
  const b = block();
  assert.match(b, /#editor #zenLivingCanvas \{[^}]*position: fixed !important;[^}]*z-index: -1 !important;/);
  assert.match(b, /html\[data-workspace-canvas-theme="themed"\]\[data-theme="dark"\] #app #editor :is\(#editorContent, #editorScrollContainer, #deskBackdropArea, #pagesContainer\),\s*html\[data-workspace-canvas-theme="themed"\] body\[data-workspace-theme\] #app #editor :is\(#editorContent, #editorScrollContainer, #deskBackdropArea, #pagesContainer\),\s*html\[data-workspace-canvas-theme\] body\.paperuss-zen-mode\[data-zen-theme\] #app #editor :is\(#editorContent, #editorScrollContainer, #deskBackdropArea, #pagesContainer\),\s*#app #editor :is\(#editorContent, #editorScrollContainer, #deskBackdropArea, #pagesContainer\) \{\s*background: transparent !important;/);
  assert.match(b, /#editor :is\(\.print-page-card, \.page-sheet, \.page-print-wrapper, \.paperuss-print-sheet, #noteBody, #printRuler\) \{\s*z-index: 1 !important;/);
});

test("P105 hides the living canvas in views without the document desk", () => {
  const b = block();
  assert.match(b, /#editor:not\(:has\(\.editor-content\.show\)\) #zenLivingCanvas,\s*#editor:is\(\.foliage-mode, \.pdf-smart-mode\) #zenLivingCanvas,\s*#editor\[data-canopy-web-mode="web"\] #zenLivingCanvas \{\s*display: none !important;/);
});

test("P105 moves the living canvas into the editor stacking context", () => {
  assert.match(BUNDLE, /const zenHost = document\.getElementById\("editor"\) \|\| document\.body; if \(this\.canvas && this\.canvas\.parentElement !== zenHost\) zenHost\.appendChild\(this\.canvas\);/);
  assert.doesNotMatch(BUNDLE, /document\.getElementById\("zenLivingCanvas"\); if \(this\.canvas && this\.canvas\.parentElement !== document\.body\)/);
});
