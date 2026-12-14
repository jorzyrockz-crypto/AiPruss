const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

// P74: the phone find panel keeps its four controls on one line.

const CSS = fs.readFileSync(path.join(__dirname, "..", "assets", "paperuss-docs.css"), "utf8");
const START = CSS.indexOf("/* P74 - the phone find panel keeps its four controls");
const block = START >= 0 ? CSS.slice(START) : "";

test("P74 sits in a phone width block", () => {
  assert.ok(START > 0, "P74 block missing");
  assert.match(block, /@media \(max-width: 640px\) \{/);
});

test("P74 stops the find row from wrapping", () => {
  assert.match(block, /#editorFindPanel \.editor-find-row \{ flex-wrap: nowrap; \}/);
});

test("P74 lets the find input take the free space", () => {
  assert.match(block, /#editorFindPanel \.editor-find-input \{ flex: 1 1 0; min-width: 0; \}/);
  assert.match(block, /#editorFindPanel \.editor-find-count \{ min-width: 40px; \}/);
});
