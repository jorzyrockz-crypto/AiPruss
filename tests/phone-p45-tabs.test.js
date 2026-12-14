const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

// P45/P52b: the home is the first screen and the tab bar stays there. A tab
// now opens its own list, not a card on the home; the Home button keeps the
// home one tap away.

const ROOT = path.join(__dirname, "..");
const CSS = fs.readFileSync(path.join(ROOT, "assets", "paperuss-docs.css"), "utf8");
const BUNDLE = fs.readFileSync(path.join(ROOT, "assets", "bundle-10.js"), "utf8");

test("P45 the tab bar stays on the home workspace", () => {
  assert.match(
    CSS,
    /body\.ap-dashboard-open #phoneTabBar\.phone-tab-bar,\s*body:has\(#apWorkspaceDashboard\.is-open\) #phoneTabBar\.phone-tab-bar\{\s*display:flex!important/,
  );
  assert.match(CSS, /#apWorkspaceDashboard\{\s*padding-bottom:calc\(76px \+ env\(safe-area-inset-bottom,0px\)\)!important/);
});

test("P52b Notes and Tasks close the home after the nav click", () => {
  assert.match(BUNDLE, /P52 - a tab opens its own list/);
  assert.match(BUNDLE, /P52c - close the home after the nav click/);
  const order = BUNDLE.slice(BUNDLE.indexOf("P52 - a tab opens its own list"), BUNDLE.indexOf("P52c - close the home after"));
  assert.match(order, /if \(allBtn\) allBtn\.click\(\);/);
});

test("P52b Tasks opens the todo hub and Notes opens All Notes", () => {
  assert.match(BUNDLE, /if \(key === "tasks"\) \{\s*var tasksBtn = navButton\("tasks"\);/);
  assert.match(BUNDLE, /var allBtn = navButton\("all"\);\s*if \(allBtn\) allBtn\.click\(\);/);
});

test("P52b no tab scrolls a home card into view", () => {
  assert.doesNotMatch(BUNDLE, /MAKE TODAY YOURS\/i\.test/);
  assert.doesNotMatch(BUNDLE, /panel\.querySelector\("\.ap-dash-recent-card"\)/);
});

test("P52e Back returns to the note list, not the home", () => {
  assert.match(BUNDLE, /P52e - Back returns to the note list/);
  const back = BUNDLE.slice(BUNDLE.indexOf("P52e - Back returns to the note list"), BUNDLE.indexOf("P52e - Back returns to the note list") + 400);
  assert.match(back, /showMobileList\(\);/);
  assert.match(back, /home\.close\(\);/);
});

test("P45 Search keeps the notes list", () => {
  assert.match(BUNDLE, /var home = window\._paperussWorkspaceDashboard;\s*if \(home && typeof home\.close === "function"\) home\.close\(\);/);
  assert.match(BUNDLE, /input\.focus\(\{ preventScroll: true \}\);/);
});
