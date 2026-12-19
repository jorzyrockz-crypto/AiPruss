const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

// P115 - the Home music pill gives its art tile more left padding.

const CSS = fs.readFileSync(path.join(__dirname, "..", "assets", "paperuss-docs.css"), "latin1");

test("P115 adds side padding to the Home music pill", () => {
  const at = CSS.indexOf("/* P115 - HOME MUSIC PILL SIDE PADDING");
  assert.ok(at > 0, "missing the P115 block");
  const block = CSS.slice(at, CSS.indexOf("/* END P115 */", at));
  assert.match(block, /html\[data-theme\] body #apWorkspaceDashboard\.ap-dashboard \.ap-dash-music-card \{\s*padding-left: 16px !important;\s*padding-right: 16px !important;\s*\}/);
  assert.ok(at > CSS.indexOf("/* P87 - HOME EDITORIAL DESK"), "P115 must come after P87");
  assert.doesNotMatch(block, /position\s*:/, "P115 must not change the pill position");
});
