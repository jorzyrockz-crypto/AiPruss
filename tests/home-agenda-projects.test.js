"use strict";
// The agenda and the projects on the home take actions: a day, a project, and
// a project marked done, all without leaving the home first.

const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const BUNDLE = fs.readFileSync(path.join(root, "assets", "bundle-10.js"), "utf8");
const CSS = fs.readFileSync(path.join(root, "assets", "paperuss-docs.css"), "utf8");

test("an agenda row is a button that carries its day", () => {
  const start = BUNDLE.indexOf("const paperussDashAgendaRow = (ev) => {");
  assert.ok(start > 0, "the agenda row builder is missing");
  const block = BUNDLE.slice(start, BUNDLE.indexOf("const paperussDashProjectRow", start));
  assert.match(block, /<button type="button" class="ap-dash-agenda-row" data-dash-event="/);
  assert.match(block, /safe\(iso\)/);
  assert.match(block, /chevron-right/);
});

test("a project row opens the project and can mark it done", () => {
  const start = BUNDLE.indexOf("const paperussDashProjectRow = (p) => {");
  assert.ok(start > 0, "the project row builder is missing");
  const block = BUNDLE.slice(start, BUNDLE.indexOf("const show=()=>{", start));
  assert.match(block, /role="button" tabindex="0"/);
  assert.match(block, /data-dash-project="/);
  assert.match(block, /data-dash-project-done="/);
  assert.match(block, /data-dash-project-open="/);
});

test("both lists use the row builders", () => {
  assert.match(BUNDLE, /const agenda=today\.slice\(0,4\)\.map\(paperussDashAgendaRow\)\.join/);
  assert.match(BUNDLE, /const projectHtml=proj\.slice\(0,3\)\.map\(paperussDashProjectRow\)\.join/);
});

test("the agenda opens the event card, with the calendar day as fallback", () => {
  const start = BUNDLE.indexOf('const agendaRow=e.target.closest("[data-dash-event]");');
  assert.ok(start > 0, "the agenda action is missing");
  const block = BUNDLE.slice(start, start + 1200);
  // The row opens the same event card the Calendar uses.
  assert.match(block, /agendaRow\.dataset\.dashEventId/);
  assert.match(block, /window\._openEventDetail\|\|window\.openEventDetailModal/);
  assert.match(block, /openDetail\(evId\)/);
  // Without an id it still lands on that day in the Calendar.
  assert.match(block, /nav-btn\[data-filter="calendar"\]/);
  assert.match(block, /state2\.calendarSelectedDate=stamp/);
  assert.match(block, /renderCalendarView\?\.\(\)/);
});

test("the agenda card adds an event through the app's own creator", () => {
  assert.match(BUNDLE, /data-dash-new-event/);
  const start = BUNDLE.indexOf('const newEventBtn=e.target.closest("[data-dash-new-event]");');
  assert.ok(start > 0, "the new-event action is missing");
  const block = BUNDLE.slice(start, start + 600);
  assert.match(block, /window\._openCalendarEventCreator/);
  assert.match(block, /openCreator\(/);
  // The plus must not also fire the card's arrow action.
  assert.match(block, /e\.stopPropagation\(\)/);
});

test("a project opens from the row, and the check marks it done", () => {
  const start = BUNDLE.indexOf('const projectDoneBtn=e.target.closest("[data-dash-project-done]");');
  assert.ok(start > 0, "the project actions are missing");
  const block = BUNDLE.slice(start, start + 900);
  assert.match(block, /api\.update\(id,\{status:"done",progress:100\}\)/);
  assert.match(block, /window\._paperussTodoUI\?\.openProject/);
  assert.match(block, /show\(\)/);
  // The check must not also fire the row below it.
  assert.match(block, /e\.stopPropagation\(\)/);
});

test("a project row also opens with the keyboard", () => {
  assert.match(BUNDLE, /panel\.addEventListener\("keydown", \(e\) => \{/);
  assert.match(BUNDLE, /e\.key !== "Enter" && e\.key !== " "/);
  assert.match(BUNDLE, /e\.target\.closest\?\.\("\[data-dash-project\]"\)/);
});

test("the row buttons stay visible on a touch screen", () => {
  assert.match(CSS, /\/\* P18\. The agenda and the projects on the home take actions\./);
  assert.match(CSS, /\.ap-dash-agenda-row\{width:100%;border:0;border-top:1px solid #edf0e9;background:transparent;font:inherit;text-align:left;cursor:pointer\}/);
  assert.match(CSS, /@media \(hover: none\), \(pointer: coarse\)\{\.ap-dash-project-actions\{opacity:1\}\}/);
});
