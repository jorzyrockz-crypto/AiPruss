const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

// P78: the phone tab bar no longer writes its display on every 800ms tick. The
// value is compared first, so the bar is left alone while its state holds.

const BUNDLE = fs.readFileSync(path.join(__dirname, "..", "assets", "bundle-10.js"), "utf8");
const START = BUNDLE.indexOf("function keepPhoneTabsInView()");
const END = START >= 0 ? BUNDLE.indexOf("})();", START) : -1;
const block = END > START ? BUNDLE.slice(START, END) : "";

test("the tab bar script is there", () => {
  assert.ok(START > 0, "keepPhoneTabsInView missing");
});

// P85: the 800ms poll is gone. The bar follows real events: a class change on
// the body, the sidebar or the editor, a size change of the editor content, a
// breakpoint change, a tap, a resize or a return to the tab.
test("the tab bar sync is event driven, not polled", () => {
  assert.doesNotMatch(block, /setInterval\(/, "no poll timer in the tab bar guard");
  // P85c: the watcher follows the live tree, because a render rebuilds the
  // editor and the sidebar after this script runs.
  assert.match(block, /new MutationObserver\(queue\)\.observe\(document\.body, \{/);
  assert.match(block, /attributes: true, subtree: true, attributeFilter: \["class"\]/);
  assert.match(block, /resizeWatcher\.observe\(content\);/);
  assert.match(block, /if \(!content \|\| content === watchedContent\) return;/);
  assert.match(block, /phoneQuery\.addEventListener\("change", queue\)/);
  // P85b: a frame paused in the background never runs, so the guard is cleared
  // when the page comes back.
  assert.match(block, /raf = 0; \/\* an animation frame paused in the background never ran \*\//);
  assert.match(block, /if \(document\.hidden\) return;\s+raf = 0;/);
});

test("the display write is remembered", () => {
  assert.match(block, /var lastBar = null;/);
  assert.match(block, /var lastDisplay = "";/);
  assert.match(block, /if \(bar === lastBar && value === lastDisplay\) return;/);
});

test("the sync writes through the guarded setter", () => {
  assert.match(block, /setBarDisplay\(bar, hide \? "none" : "flex"\);/);
  const writes = block.split('style.setProperty("display"').length - 1;
  assert.equal(writes, 1, "the display must be written in one place only");
  const setter = block.slice(block.indexOf("function setBarDisplay"));
  assert.ok(
    setter.indexOf('style.setProperty("display"') < setter.indexOf("function sync"),
    "the one write must sit in setBarDisplay"
  );
});

test("the setter still writes an important display", () => {
  assert.match(block, /bar\.style\.setProperty\("display", value, "important"\);/);
});

test("the hide decision is unchanged", () => {
  assert.match(block, /var hide = !phone \|\| docOpen \|\|/);
  assert.match(block, /document\.body\.classList\.contains\("phone-drawer-open"\)/);
  assert.match(block, /sidebar\.classList\.contains\("open"\)/);
});
