const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

// P77: the phone app bar no longer flickers. It follows the page scrollers
// only, keeps one baseline per scroller, and waits for the layout to settle
// after each move.

const BUNDLE = fs.readFileSync(path.join(__dirname, "..", "assets", "bundle-10.js"), "utf8");
const START = BUNDLE.indexOf("function initPaperussPhoneHeaderScroll()");
const block = START >= 0 ? BUNDLE.slice(START, START + 3200) : "";

test("the phone app bar script is there", () => {
  assert.ok(START > 0, "initPaperussPhoneHeaderScroll missing");
  assert.match(block, /classList\.toggle\("phone-header-hidden", hidden\)/);
});

test("only the page scrollers move the app bar", () => {
  assert.match(block, /PAGE_SCROLLERS = \["editorContent", "editorScroll", "noteList", "note-list"\]/);
  assert.match(block, /function followsPage\(target\)/);
  assert.match(block, /#phoneSheet,#imgSheet/);
  assert.match(block, /if \(!followsPage\(target\)\) return;/);
});

test("a new scroller starts its own baseline", () => {
  assert.match(block, /if \(target !== lastTarget\) \{ lastTarget = target; lastTop = top; return; \}/);
});

test("the bar waits for the page to settle after a move", () => {
  assert.match(block, /lastToggle = Date\.now\(\);/);
  assert.match(block, /if \(stamp - lastToggle < 400\) \{ lastTop = top; return; \}/);
});

test("the hide and show thresholds stay apart", () => {
  assert.match(block, /else if \(delta > 10\) setHidden\(true\);/);
  assert.match(block, /else if \(delta < -10\) setHidden\(false\);/);
});
