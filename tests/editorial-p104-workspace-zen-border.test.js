const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

// P104 - dark workspace and Zen themes use the theme border token instead of
// the legacy fixed dark green border, and the page card gets a dark shadow.

const ROOT = path.join(__dirname, "..");
const CSS = fs.readFileSync(path.join(ROOT, "assets", "paperuss-docs.css"), "latin1");

function block() {
  const at = CSS.indexOf("/* P104 - WORKSPACE ZEN BORDER");
  assert.ok(at > 0, "missing the P104 block");
  const end = CSS.indexOf("/* END P104 */", at);
  assert.ok(end > at, "missing the P104 end marker");
  return CSS.slice(at, end);
}

test("P104 replaces the legacy dark border token on workspace and Zen page surfaces", () => {
  const b = block();
  assert.match(b, /html\[data-workspace-canvas-theme="themed"\]\[data-theme="dark"\] body:is\(\[data-workspace-theme\], \.paperuss-zen-mode\[data-zen-theme\]\) :is\(#noteBody, \.note-editor, \.print-page-card, \.page-content-slot, \.page-sheet, \.canopy-canvas-card, \.canopy-page-card, \.cw-viewport-shell\) \{\s*--border: var\(--zen-hud-border\) !important;\s*border-color: var\(--zen-hud-border\) !important;/);
});

test("P104 themes the dark workspace page card outline and shadow", () => {
  const b = block();
  assert.match(b, /html\[data-theme="dark"\] body:is\(\[data-workspace-theme\], \.paperuss-zen-mode\[data-zen-theme\]\) #editor \.pages-container \.print-page-card \{\s*outline-color: var\(--zen-hud-border\) !important;\s*box-shadow: 0 1px 2px rgba\(0, 0, 0, \.28\), 0 18px 44px rgba\(0, 0, 0, \.38\) !important;/);
});
