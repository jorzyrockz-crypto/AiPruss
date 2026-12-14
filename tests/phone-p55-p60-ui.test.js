const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

// P55-P60: phone UI refinements.
// P55 the Home music pill sat behind the phone tab bar.
// P56 Calendar day names were 6.5px and the controls 34px high.
// P57 Todos and Media Hub controls were under the 44px touch target.
// P58 Small labels fell to 9-10px.
// P59 Two tall dialogs had no phone rule.
// P60 Toasts stacked wider than the screen.

const CSS = fs.readFileSync(path.join(__dirname, "..", "assets", "paperuss-docs.css"), "utf8");
const START = CSS.indexOf("P55 - THE HOME MUSIC PILL CLEARS THE PHONE TAB BAR");
const block = START > 0 ? CSS.slice(START) : "";

test("P55-P60 blocks exist inside a phone width", () => {
  assert.ok(START > 0, "P55-P60 block missing");
  assert.match(block, /@media \(max-width:640px\)\{/);
  ["P56 - THE CALENDAR WEEK IS READABLE", "P57 - TODOS AND MEDIA HUB", "P58 - A READABLE TEXT FLOOR", "P59 - THE TWO TALL DIALOGS", "P60 - TOASTS FIT A PHONE"].forEach((name) => {
    assert.ok(block.includes(name), `${name} missing`);
  });
});

test("P55 lifts the Home music pill above the tab bar", () => {
  assert.match(block, /body\.ap-dashboard-open #apWorkspaceDashboard \.ap-dash-music-card,[\s\S]*?bottom:calc\(76px \+ env\(safe-area-inset-bottom,0px\)\)!important/);
  assert.match(block, /#apWorkspaceDashboard \.ap-dash-main,[\s\S]*?padding-bottom:calc\(164px \+ env\(safe-area-inset-bottom,0px\)\)!important/);
  assert.match(block, /#apWorkspaceDashboard \.ap-dash-music-card,[\s\S]*?z-index:99980!important/);
});

test("P55b pins the pill between two fixed edges", () => {
  assert.match(block, /P55b - THE HOME MUSIC PILL KEEPS ITS PLACE/);
  assert.match(block, /#apWorkspaceDashboard \.ap-dash-music-card:hover,[\s\S]*?left:9px!important;[\s\S]*?transform:none!important/);
});

test("P59b keeps the Leaves Architect height cap by id", () => {
  assert.match(block, /#leavesArchitectOverlay \.paperuss-leaves-architect-modal\{[\s\S]*?max-height:calc\(100dvh - 16px/);
});

test("P56 makes the calendar week readable", () => {
  assert.match(block, /body #calendarView \.cdh-name\{[\s\S]*?font-size:10\.5px!important/);
  assert.match(block, /\.cdh-name \.cdh-abbr\{display:inline!important\}/);
  assert.match(block, /\.cdh-name \.cdh-full\{display:none!important\}/);
  assert.match(block, /\.cal-nav-arrow\{[\s\S]*?width:44px!important/);
  assert.match(block, /\.cal-create-event-btn\{[\s\S]*?min-height:44px!important/);
  assert.match(block, /\.cal-today-pill\{[\s\S]*?min-height:40px!important/);
});

test("P57 gives Todos and Media Hub 44px controls", () => {
  assert.match(block, /#tasksTabs \.mh-tab\{[\s\S]*?min-height:44px!important/);
  assert.match(block, /\.task-create-bar \.btn\{[\s\S]*?min-height:44px!important/);
  assert.match(block, /#mediaHubView \.mh-tab\{[\s\S]*?min-height:44px!important/);
});

test("P58 keeps a readable text floor", () => {
  assert.match(block, /\.mh-stat-pill,[\s\S]*?font-size:11px!important/);
  assert.match(block, /\.cal-hour-indicator\{font-size:10px!important\}/);
});

test("P59 fits both tall dialogs inside the screen", () => {
  assert.match(block, /\.modal-overlay>\.modal\.paperuss-leaves-architect-modal\{[\s\S]*?max-height:calc\(100dvh - 16px - env\(safe-area-inset-top,0px\) - env\(safe-area-inset-bottom,0px\)\)!important/);
  assert.match(block, /\.leaves-arch-body\{[\s\S]*?overflow-y:auto!important/);
  assert.match(block, /#paperussZenControlsOverlay \.paperuss-page-setup-modal\{[\s\S]*?max-width:calc\(100vw - 20px\)!important/);
});

test("P60 fits a toast stack on a phone", () => {
  assert.match(block, /#toast-container\{[\s\S]*?max-height:50dvh!important/);
  assert.match(block, /\.toast\{[\s\S]*?min-width:0!important/);
});

test("P56 markup carries a full and a short weekday name", () => {
  const js = fs.readFileSync(path.join(__dirname, "..", "assets", "bundle-10.js"), "utf8");
  assert.match(js, /<span class="cdh-name"><span class="cdh-full">\$\{dayName\}<\/span><span class="cdh-abbr">\$\{dayName\.slice\(0, 3\)\}<\/span><\/span>/);
});
