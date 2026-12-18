const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

// P103 - workspace toolbar contrast fixes and tablet page setup wrap.

const ROOT = path.join(__dirname, "..");
const CSS = fs.readFileSync(path.join(ROOT, "assets", "paperuss-docs.css"), "latin1");

function block() {
  const at = CSS.indexOf("/* P103 - WORKSPACE TOOLBAR CONTRAST");
  assert.ok(at > 0, "missing the P103 block");
  const end = CSS.indexOf("/* END P103 */", at);
  assert.ok(end > at, "missing the P103 end marker");
  return CSS.slice(at, end);
}

test("P103 keeps the header New button ink and icon visible", () => {
  const b = block();
  assert.match(b, /#appHeader\.header \.header-actions \.header-new-btn,\s*html\[data-theme\] body #appHeader\.header \.header-actions \.header-new-btn :is\(span, svg, i\) \{\s*color: var\(--ed-sheet, var\(--paper-bg, var\(--surface, #ffffff\)\)\) !important;/);
});

test("P103 keeps the notification badge, avatar and Foliage accents readable", () => {
  const b = block();
  assert.match(b, /#appHeader\.header \.header-utility-cluster span\.notif-badge \{\s*background: #dc2626 !important;\s*color: #ffffff !important;\s*opacity: 1 !important;/);
  assert.match(b, /#appHeader\.header \.header-utility-cluster \.profile-avatar-btn \{\s*background: var\(--accent\) !important;\s*color: var\(--bg, #ffffff\) !important;/);
  assert.match(b, /#appHeader\.header \.header-utility-cluster \.profile-avatar-btn > span,\s*html\[data-theme\] body \.foliage-crop-tab-btn\.active,\s*html\[data-theme\] body \.foliage-freecrop-launch-btn \{\s*color: var\(--bg, #ffffff\) !important;/);
});

test("P103 raises the search key, Foliage and page setup hint ink", () => {
  const b = block();
  assert.match(b, /#appHeader\.header \.search-wrap \.kbd,\s*html\[data-theme\] body \.foliage-notes-head small,\s*html\[data-theme\] body \.foliage-empty-tip,\s*html\[data-theme\] body \.paperuss-print-setup-pop \.ribbon-opt small \{\s*color: var\(--fg-secondary, #475569\) !important;/);
});

test("P103 wraps the page setup bar on tablet widths so no control is hidden", () => {
  const b = block();
  assert.match(b, /@media \(max-width: 1024px\) \{\s*html\[data-theme\] body #paperussPrintSetupBar\.paperuss-print-setup \{\s*height: auto !important;\s*padding: 5px 7px !important;/);
  assert.match(b, /#paperussPrintSetupBar \.paperuss-print-setup-row \{\s*flex: 1 1 auto !important;\s*flex-wrap: wrap !important;\s*justify-content: center !important;\s*overflow: visible !important;\s*row-gap: 2px !important;/);
  assert.match(b, /#paperussPrintSetupBar \.paperuss-print-setup-btn \{\s*padding: 0 8px !important;\s*font-size: 12px !important;/);
});
