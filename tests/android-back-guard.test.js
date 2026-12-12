"use strict";
// Android gesture Back close guard. It runs only in the installed app on
// Android. A browser tab keeps normal Back behavior. The first Back swipe
// adds the dummy entry again. A second Back swipe in a row still closes.

const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const HTML = fs.readFileSync(path.join(root, "PapeRuss-v60.1.0-tablet-edition.html"), "utf8");
const CSS = fs.readFileSync(path.join(root, "assets", "paperuss-docs.css"), "utf8");

test("the page edge has no scroll bounce and no pull to refresh", () => {
  assert.match(CSS, /html,\s*body\s*\{\s*overscroll-behavior:\s*none\s*!important;?\s*\}/);
  // The rule must sit after the companion 3.1 block, which is last in file.
  assert.ok(CSS.indexOf("html, body { overscroll-behavior: none !important; }") > CSS.indexOf("bfIdleAlive"));
});

test("the Back guard is present once and checks the installed mode first", () => {
  assert.equal((HTML.match(/paperuss-android-back-guard/g) || []).length, 1);
  const i = HTML.indexOf("paperuss-android-back-guard");
  const block = HTML.slice(i, HTML.indexOf("</script>", i));
  assert.match(block, /display-mode:\s*standalone/);
  assert.match(block, /navigator\.standalone/);
  assert.match(block, /Android/);
  assert.match(block, /if\s*\(!installed\)\s*return;/);
});

test("the guard re-arms on the first swipe and lets a quick second swipe close", () => {
  const i = HTML.indexOf("paperuss-android-back-guard");
  const block = HTML.slice(i, HTML.indexOf("</script>", i));
  assert.match(block, /addEventListener\("popstate"/);
  assert.match(block, /history\.pushState\(\{\s*paperussBackGuard:\s*true/);
  assert.match(block, /quickSecond/);
  assert.match(block, /2500/);
  assert.match(block, /armed\s*=\s*false/);
});

test("the app window swipes stay in place", () => {
  // Left edge opens the tablet side panel. Right swipe shows the note list.
  assert.match(HTML, /function initTouchGestures\(\)/);
  const ten = fs.readFileSync(path.join(root, "assets", "bundle-10.js"), "utf8");
  assert.match(ten, /function initSwipeNavigation\(\)/);
  assert.match(ten, /showMobileList\(\)/);
});
