const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

// P75: the other phone floating panels keep their edge and their inner lines in
// the dark theme and in the Zen themes.

const CSS = fs.readFileSync(path.join(__dirname, "..", "assets", "paperuss-docs.css"), "utf8");
const START = CSS.indexOf("/* P75 - the other phone floating panels keep their edge and");
const block = START >= 0 ? CSS.slice(START) : "";

test("P75 sits in a phone width block", () => {
  assert.ok(START > 0, "P75 block missing");
  assert.match(block, /@media \(max-width: 640px\) \{/);
});

test("P75 covers the named phone panels", () => {
  [".editor-more-panel", ".tag-popover", ".sort-popover", ".doc-inspector-popover"].forEach((name) => {
    assert.ok(block.includes(name), `${name} missing`);
  });
});

test("P75 leaves the phone-hidden doc hub out", () => {
  assert.ok(!block.includes("doc-hub-panel"), "the doc hub is not shown on a phone");
});

test("P75 gives the panels one fill, one line and no shadow", () => {
  assert.match(block, /--flat-line: color-mix\(in srgb, var\(--fg\) 26%, transparent\);/);
  assert.match(block, /--border: var\(--flat-line\);/);
  assert.match(block, /--border-muted: var\(--flat-line\);/);
  assert.match(block, /background-color: var\(--bg\) !important;/);
  assert.match(block, /background-image: linear-gradient\(var\(--surface\), var\(--surface\)\) !important;/);
  assert.match(block, /border-color: var\(--flat-line\) !important;/);
  assert.match(block, /box-shadow: none !important;/);
  assert.match(block, /backdrop-filter: none !important;/);
});

test("P75 names the ids that carry their own shadow", () => {
  ["#tableGridPicker", "#szDropdown", "#alignDropdown", "#scaleDropdown"].forEach((name) => {
    assert.ok(block.includes(name), `${name} missing`);
  });
});

test("P75 raises the line in the dark theme", () => {
  assert.match(block, /\[data-theme="dark"\] body :is\(\.editor-more-panel,/);
  assert.match(block, /--flat-line: color-mix\(in srgb, var\(--fg\) 38%, transparent\);/);
});

test("P75 stays out of the modal and toast surfaces", () => {
  assert.doesNotMatch(block, /\.modal\b/);
  assert.doesNotMatch(block, /\.toast\b/);
});
