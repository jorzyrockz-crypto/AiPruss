const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

// P102 - Clear Done button in Zen Controls on dark themes.

const ROOT = path.join(__dirname, "..");
const CSS = fs.readFileSync(path.join(ROOT, "assets", "paperuss-docs.css"), "latin1");

function block() {
  const at = CSS.indexOf("/* P102 - DARK ZEN DONE BUTTON");
  assert.ok(at > 0, "missing the P102 block");
  const end = CSS.indexOf("/* END P102 */", at);
  assert.ok(end > at, "missing the P102 end marker");
  return CSS.slice(at, end);
}

test("P102 gives the dark Zen Done button a clear accent border and fill", () => {
  const b = block();
  assert.match(b, /html\[data-theme="dark"\] body #paperussZenControlsOverlay \.paperuss-page-setup-modal \.btn\[data-close\],[\s\S]*\.btn\[data-close\] \{\s*background: color-mix\(in srgb, var\(--accent\) 16%, var\(--overlay, var\(--card\)\)\) !important;\s*border: 1px solid var\(--accent\) !important;\s*color: var\(--fg\) !important;\s*font-weight: 600 !important;/);
});

test("P102 keeps the Done button clear on hover and covers workspace and Zen mode", () => {
  const b = block();
  assert.match(b, /body\[data-workspace-theme\] #paperussZenControlsOverlay \.paperuss-page-setup-modal \.btn\[data-close\]/);
  assert.match(b, /body\.paperuss-zen-mode\[data-zen-theme\] #paperussZenControlsOverlay \.paperuss-page-setup-modal \.btn\[data-close\]/);
  assert.match(b, /\.btn\[data-close\]:hover \{\s*background: color-mix\(in srgb, var\(--accent\) 26%, var\(--overlay, var\(--card\)\)\) !important;\s*border-color: var\(--accent-emphasis\) !important;\s*color: var\(--fg\) !important;/);
});
