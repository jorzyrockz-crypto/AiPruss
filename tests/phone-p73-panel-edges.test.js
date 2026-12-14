const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

// P73: the phone panels keep a visible edge and visible inner lines in the dark
// theme and in the Zen themes.

const CSS = fs.readFileSync(path.join(__dirname, "..", "assets", "paperuss-docs.css"), "utf8");
const START = CSS.indexOf("/* P73 - the phone panels keep a visible edge");
const END = CSS.indexOf("/* P74 - the phone find panel keeps its four controls");
const block = START >= 0 ? CSS.slice(START, END > START ? END : undefined) : "";

test("P73 sits in a phone width block", () => {
  assert.ok(START > 0, "P73 block missing");
  assert.match(block, /@media \(max-width: 640px\) \{/);
});

test("P73 gives the panels their own line token for the inner lines", () => {
  ["#notifPanel", ".profile-panel", "#imgSheet", "#tblSheet", "#tblTools", "#editorFindPanel"].forEach((name) => {
    assert.ok(block.includes(name), `${name} missing`);
  });
  assert.match(block, /--flat-line: color-mix\(in srgb, var\(--fg\) 26%, transparent\);/);
  assert.match(block, /--border: var\(--flat-line\);/);
  assert.match(block, /border-color: var\(--flat-line\) !important;/);
});

test("P73 raises the line in the dark theme", () => {
  assert.match(block, /\[data-theme="dark"\] body #notifPanel,/);
  assert.match(block, /--flat-line: color-mix\(in srgb, var\(--fg\) 38%, transparent\);/);
});

test("P73 leaves the panel fill on --surface in every theme", () => {
  assert.doesNotMatch(block, /--fg\) 3%/);
  assert.doesNotMatch(block, /background:/);
});

test("P73 keeps the light theme line at 26%", () => {
  const light = block.slice(0, block.indexOf('[data-theme="dark"]'));
  assert.match(light, /color-mix\(in srgb, var\(--fg\) 26%, transparent\)/);
});
