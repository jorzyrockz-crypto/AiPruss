const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

// P39 phone polish: the app bar fits its actions, hides on scroll and the
// mini player follows it. The source and the cascade are the contract.

const ROOT = path.join(__dirname, "..");
const BUNDLE = fs.readFileSync(path.join(ROOT, "assets", "bundle-10.js"), "utf8");
const CSS = fs.readFileSync(path.join(ROOT, "assets", "paperuss-docs.css"), "utf8");

test("P39 the phone app bar fits its actions and hides on scroll", () => {
  assert.match(CSS, /#appHeader \.header-actions\{[\s\S]*?gap:2px!important/);
  assert.match(CSS, /#appHeader \.ap-dashboard-home-btn\{[\s\S]*?font-size:0!important/);
  assert.match(CSS, /body\.phone-header-hidden #appHeader\{[\s\S]*?margin-top:calc\(-1 \* var\(--phone-header-h\)\)!important/);
  assert.match(CSS, /body\.phone-header-hidden #appHeader\{[\s\S]*?opacity:0!important/);
  assert.match(CSS, /body\.phone-header-hidden #editor\{top:0!important\}/);
  assert.match(CSS, /body\.phone-header-hidden #noteList\.note-list\{top:0!important\}/);
  assert.match(BUNDLE, /__paperussPhoneHeaderScroll/);
  assert.match(BUNDLE, /classList\.toggle\("phone-header-hidden", hidden\)/);
});

test("P39 a phone toast stays inside the screen", () => {
  assert.match(CSS, /#toast-container\{left:12px!important;right:12px!important;transform:none!important/);
  assert.match(CSS, /#toast-container \.toast\{[\s\S]*?max-width:100%!important/);
});

test("P39 the mini player is centred under the bar and rides up with it", () => {
  assert.match(CSS, /\.paperuss-mini-player\{[\s\S]*?left:50%!important/);
  assert.match(CSS, /\.paperuss-mini-player\{[\s\S]*?top:calc\(var\(--phone-header-h\) \+ 8px\)!important/);
  assert.match(CSS, /body\.phone-header-hidden \.paperuss-mini-player\{top:8px!important\}/);
});

test("P39 the calendar week fits a phone screen", () => {
  assert.match(CSS, /#calWorkspace \.cal-week-header-row\{grid-template-columns:34px repeat\(7,minmax\(0,1fr\)\)!important/);
  assert.match(CSS, /#calWorkspace \.cal-hour-track-row\{grid-template-columns:34px repeat\(7,minmax\(0,1fr\)\)!important/);
  assert.match(CSS, /#calWorkspace \.cal-weekly-view\{[\s\S]*?min-width:0!important/);
  assert.match(CSS, /\.tasks-view \.tasks-body\{[\s\S]*?padding-bottom:calc\(84px/);
});

test("P39 the round home arrow opens the open document on a phone", () => {
  assert.match(BUNDLE, /class="ap-dash-continue" data-dash-action="workspace"/);
  assert.match(BUNDLE, /else if\(a==="workspace"\)\{close\(\);/);
  assert.match(BUNDLE, /window\.selectNote\(_wid\)/);
});
