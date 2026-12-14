const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

// P52: a workspace view owns a phone screen. The note list must not paint its
// head over the calendar or the todo hub, and each panel keeps its own frame.

const CSS = fs.readFileSync(path.join(__dirname, "..", "assets", "paperuss-docs.css"), "utf8");
const start = CSS.indexOf("P52 - ONE PHONE WORKSPACE AT A TIME");
const block = start > 0 ? CSS.slice(start) : "";

test("P52 block exists inside a phone width", () => {
  assert.ok(start > 0, "P52 block missing");
  assert.match(block, /@media \(max-width:640px\)\{/);
});

test("P52 hides the note list while a workspace shows", () => {
  assert.match(block, /body:has\(#calendarView\.show\) #noteList\.note-list/);
  assert.match(block, /body:has\(#tasksView\.show\) #noteList\.note-list/);
  assert.match(block, /body:has\(#mediaHubView\.show\) #noteList\.note-list/);
  assert.match(block, /body:has\(#settingsView\.show\) #noteList\.note-list/);
  assert.match(block, /display:none!important/);
});

test("P52 lets the calendar page scroll under the tab bar", () => {
  assert.match(block, /body #calendarView\.calendar-view\.show\{[\s\S]*?overflow-y:auto!important/);
  assert.match(block, /padding:8px 8px calc\(80px \+ env\(safe-area-inset-bottom,0px\)\)!important/);
});

test("P52 keeps the whole day name inside a 43px column", () => {
  const name = block.slice(block.indexOf(".cdh-name{"));
  assert.match(name, /font-size:6\.5px!important/);
  assert.match(name, /overflow:hidden!important/);
  assert.match(name, /white-space:nowrap!important/);
});

test("P52 stacks the todo head and scrolls the todo page", () => {
  assert.match(block, /body #tasksView\.tasks-view\.show\{[\s\S]*?overflow-y:auto!important/);
  assert.match(block, /body #tasksView \.tasks-header\{[\s\S]*?flex-wrap:wrap!important/);
  assert.match(block, /body #tasksView #tasksTabs\{[\s\S]*?overflow-x:auto!important/);
});

test("P52 gives media hub and settings the tab bar room", () => {
  const mh = block.slice(block.indexOf(".mh-body{"));
  assert.match(mh, /padding-bottom:calc\(84px \+ env\(safe-area-inset-bottom,0px\)\)!important/);
  assert.match(block, /body #settingsView\.settings-view\.show\{[\s\S]*?padding-bottom:calc\(84px/);
});
