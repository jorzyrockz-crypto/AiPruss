const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

// P78: the phone tab bar no longer writes its display on every 800ms tick. The
// value is compared first, so the bar is left alone while its state holds.

const BUNDLE = fs.readFileSync(path.join(__dirname, "..", "assets", "bundle-10.js"), "utf8");
const START = BUNDLE.indexOf("function keepPhoneTabsInView()");
const block = START >= 0 ? BUNDLE.slice(START, START + 2600) : "";

test("the tab bar script is there", () => {
  assert.ok(START > 0, "keepPhoneTabsInView missing");
  assert.match(block, /setInterval\(sync, 800\)/);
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
