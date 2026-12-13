const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

// P45: the phone tabs lead to the matching card on the home workspace, and the
// tab bar stays visible there.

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

test("P45 Notes opens the recent notes card", () => {
  assert.match(BUNDLE, /if \(homePanel && typeof homePanel\.open === "function"\) homePanel\.open\(\);/);
  assert.match(BUNDLE, /: panel\.querySelector\("\.ap-dash-recent-card"\)/);
});

test("P45 Tasks opens the today card", () => {
  assert.match(BUNDLE, /if \(key === "tasks"\) \{\s*var tasksBtn = navButton\("tasks"\);/);
  assert.match(BUNDLE, /\.filter\(function \(item\) \{ return \/MAKE TODAY YOURS\/i\.test\(item\.textContent \|\| ""\); \}\)\[0\]/);
});

test("P45 Search keeps the notes list", () => {
  assert.match(BUNDLE, /var home = window\._paperussWorkspaceDashboard;\s*if \(home && typeof home\.close === "function"\) home\.close\(\);/);
  assert.match(BUNDLE, /input\.focus\(\{ preventScroll: true \}\);/);
});
