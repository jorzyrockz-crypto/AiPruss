const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

const BUNDLE = fs.readFileSync(path.join(__dirname, "..", "assets", "bundle-10.js"), "latin1");

test("exiting Foliage presentation restores the document cursor", () => {
  const start = BUNDLE.indexOf("function foliageExitPresent()");
  assert.ok(start >= 0, "presentation exit handler exists");
  const end = BUNDLE.indexOf("function foliagePresent(", start);
  const body = BUNDLE.slice(start, end);
  assert.match(body, /document\.body\.style\.cursor\s*=\s*["']{2}/);
  assert.ok(body.indexOf("document.body.style.cursor") < body.indexOf("if(!foliagePresenter)return"),
    "restore the cursor even if the presenter state was already cleared");
});

test("an idle HUD timer cannot hide the cursor after presentation has been removed", () => {
  const start = BUNDLE.indexOf("function resetHud()");
  assert.ok(start >= 0, "presentation HUD reset handler exists");
  const end = BUNDLE.indexOf("overlay.addEventListener(\"pointermove\"", start);
  const body = BUNDLE.slice(start, end);
  assert.match(body, /if\s*\(!overlay\.isConnected\)\s*return/);
  assert.ok(body.indexOf("!overlay.isConnected") < body.indexOf('document.body.style.cursor = "none"'),
    "the detached overlay check must run before hiding the cursor");
});
