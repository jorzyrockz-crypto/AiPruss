const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

// P91 - tablet toolbar wrap and square header avatar.

const ROOT = path.join(__dirname, "..");
const CSS = fs.readFileSync(path.join(ROOT, "assets", "paperuss-docs.css"), "latin1");

function block() {
  const at = CSS.indexOf("/* P91 - TABLET TOOLBAR WRAP AND SQUARE AVATAR");
  assert.ok(at > 0, "missing the P91 block");
  const end = CSS.indexOf("\n/* ", at + 10);
  return end > 0 ? CSS.slice(at, end) : CSS.slice(at);
}

test("P91 wraps the format bar from tablet width up and never clips it", () => {
  const b = block();
  assert.match(b, /@media \(min-width: 641px\) \{\s*html\[data-theme\] body #editor #formatBar \{[^}]*flex-wrap: wrap !important;[^}]*height: auto !important;[^}]*min-height: 48px !important;[^}]*max-height: none !important;[^}]*overflow: visible !important;[^}]*row-gap: 0 !important;[^}]*padding: 4px 14px !important;/);
});

test("P91 keeps tablet toolbar tools at a 36 x 40 touch size", () => {
  const b = block();
  assert.match(b, /@media \(min-width: 641px\) and \(max-width: 1366px\), \(min-width: 641px\) and \(pointer: coarse\) \{/);
  assert.match(b, /html\[data-theme\] body #editor #formatBar \.tool-btn \{[^}]*height: 40px !important;[^}]*min-height: 40px !important;[^}]*min-width: 36px !important;[^}]*\}/);
});

test("P91 keeps the touch-tablet header avatar square", () => {
  const b = block();
  assert.match(b, /html\[data-theme\] body\.paperuss-tablet-mode #appHeader \.header-utility-cluster \.profile-avatar-btn \{[^}]*width: 36px !important;[^}]*min-width: 36px !important;[^}]*height: 36px !important;[^}]*min-height: 36px !important;[^}]*\}/);
});

test("P91 keeps the header actions on screen at 641-760 px portrait", () => {
  const b = block();
  assert.match(b, /@media \(min-width: 641px\) and \(max-width: 760px\) and \(orientation: portrait\) \{\s*html\[data-theme\] body\.paperuss-tablet-mode #appHeader #headerDocumentZone \{[^}]*min-width: 0 !important;[^}]*flex: 1 1 0 !important;[^}]*\}\s*html\[data-theme\] body\.paperuss-tablet-mode #appHeader \.header-actions \{[^}]*max-width: none !important;[^}]*flex: 0 0 auto !important;[^}]*overflow: visible !important;[^}]*\}/);
});

test("P91 stays out of phone widths, modals, transitions and doubled ids", () => {
  const b = block();
  assert.doesNotMatch(b, /max-width:\s*640px/);
  assert.doesNotMatch(b, /\.modal\b/);
  assert.doesNotMatch(b, /\.toast\b/);
  assert.doesNotMatch(b, /transition:\s*all/);
  assert.doesNotMatch(b, /gradient\(/);
  assert.doesNotMatch(b, /#[\w-]+#[\w-]+/);
});
