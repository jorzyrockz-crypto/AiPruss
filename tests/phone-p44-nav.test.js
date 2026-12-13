const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

// P44: every phone list uses the same top navigation: menu, search, actions.

const ROOT = path.join(__dirname, "..");
const CSS = fs.readFileSync(path.join(ROOT, "assets", "paperuss-docs.css"), "utf8");

const start = CSS.indexOf("P44 - ONE TOP NAVIGATION");
const block = start > 0 ? CSS.slice(start) : "";

test("P44 the list header shows the menu button", () => {
  assert.ok(start > 0, "P44 block missing");
  assert.match(block, /#appHeader:not\(\.mobile-editor-visible\) #menuToggle\{\s*display:inline-flex!important/);
  assert.match(block, /#appHeader:not\(\.mobile-editor-visible\) \.header-left\{\s*display:none!important/);
});

test("P44 the list header keeps the search and shows the actions", () => {
  assert.match(block, /#appHeader:not\(\.mobile-editor-visible\) \.search-wrap\{[\s\S]*?flex:1 1 auto!important/);
  assert.match(block, /#appHeader:not\(\.mobile-editor-visible\) \.header-actions\{\s*display:flex!important/);
});

test("P44 the dashboard and the document editor are left alone", () => {
  // Every P44 selector must be limited to the list header.
  const selectors = block.split("\n").filter((line) => line.includes("body:not(.ap-dashboard-open)"));
  assert.ok(selectors.length >= 5);
  for (const line of selectors) {
    assert.match(line, /body:not\(\.ap-dashboard-open\) #appHeader/);
  }
});

test("P44 the menu button has no box", () => {
  assert.match(block, /#appHeader #menuToggle\{\s*background:transparent!important/);
});
