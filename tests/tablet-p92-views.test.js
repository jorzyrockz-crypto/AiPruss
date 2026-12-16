const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

// P92 - tablet calendar, tasks, dialogs and AI settings.

const ROOT = path.join(__dirname, "..");
const CSS = fs.readFileSync(path.join(ROOT, "assets", "paperuss-docs.css"), "latin1");

function block() {
  const at = CSS.indexOf("/* P92 - TABLET CALENDAR, TASKS, DIALOGS AND AI SETTINGS");
  assert.ok(at > 0, "missing the P92 block");
  const end = CSS.indexOf("\n/* ", at + 10);
  return end > 0 ? CSS.slice(at, end) : CSS.slice(at);
}

test("P92 calendar top bar wraps with 40px controls", () => {
  const b = block();
  assert.match(b, /@media \(min-width: 641px\) \{/);
  assert.match(b, /body #calendarView \.cal-topbar \{[^}]*flex-wrap: wrap !important;[^}]*row-gap: 8px !important;/);
  assert.match(b, /body #calendarView \.cal-nav-arrow \{[^}]*flex: 0 0 auto !important;[^}]*width: 40px !important;[^}]*min-width: 40px !important;[^}]*height: 40px !important;[^}]*min-height: 40px !important;/);
  assert.match(b, /body #calendarView \.btn\.cal-today-pill \{[^}]*height: 40px !important;[^}]*min-height: 40px !important;/);
  assert.match(b, /body #calendarView \.cal-seg-btn \{[^}]*height: 40px !important;[^}]*min-height: 40px !important;/);
  assert.match(b, /body #calendarView \.cal-create-event-btn \{[^}]*height: 40px !important;[^}]*min-height: 40px !important;/);
});

test("P92 week header shows one day name above phone width", () => {
  const b = block();
  assert.match(b, /body #calendarView \.cdh-name \.cdh-abbr \{ display: none !important; \}/);
  assert.match(b, /body #calendarView \.cdh-name \.cdh-full \{ display: inline !important; \}/);
});

test("P92 tasks and dialog controls reach the 40px touch floor", () => {
  const b = block();
  assert.match(b, /body #tasksView #tasksTabs \.mh-tab \{[^}]*min-height: 40px !important;[^}]*height: 40px !important;/);
  assert.match(b, /body #tasksView #taskCreateBar \.v46-view-pill-btn \{[^}]*min-height: 40px !important;[^}]*height: 40px !important;/);
  assert.match(b, /body \.v47-task-modal \.v47-qchip \{[^}]*min-height: 40px !important;/);
  assert.match(b, /body \.v445-eem-footer \.btn \{[^}]*min-height: 40px !important;/);
  assert.match(b, /body \.paperuss-ai-settings-dialog \.paperuss-ai-provider-grid button \{[^}]*min-height: 40px !important;/);
});

test("P92 event editor stacks below 901px and keeps zero-minimum tracks above", () => {
  const b = block();
  assert.match(b, /@media \(min-width: 721px\) and \(max-width: 900px\) \{\s*html\[data-theme\] body \.v445-eem-body-columns \{[^}]*grid-template-columns: minmax\(0, 1fr\) !important;[^}]*max-height: calc\(100dvh - 190px\) !important;[^}]*overflow-y: auto !important;/);
  assert.match(b, /body\.paperuss-tablet-mode \.v445-event-editor-modal \{[^}]*width: min\(840px, calc\(100vw - 24px\)\) !important;[^}]*max-width: min\(840px, calc\(100vw - 24px\)\) !important;/);
  assert.match(b, /body \.v445-eem-body-columns \{[^}]*grid-template-columns: minmax\(0, 1\.15fr\) minmax\(0, 1fr\) !important;/);
  assert.match(b, /body \.v445-eem-grid-2 \{[^}]*grid-template-columns: repeat\(2, minmax\(0, 1fr\)\) !important;/);
  assert.match(b, /body \.v445-eem-field input,\s*html\[data-theme\] body \.v445-eem-field select,\s*html\[data-theme\] body \.v445-eem-field textarea \{[^}]*min-width: 0 !important;[^}]*max-width: 100% !important;/);
});

test("P92 keeps the dialog close buttons square and icon-only", () => {
  const b = block();
  assert.match(b, /body \.paperuss-dialog-header \.icon-btn\[aria-label\]::after \{[^}]*content: none !important;[^}]*display: none !important;/);
  assert.match(b, /body \.v445-event-editor-modal \.v454-event-card-close,\s*html\[data-theme\] body \.pj-project-dialog \.v454-event-card-close \{[^}]*width: 40px !important;[^}]*height: 40px !important;[^}]*min-height: 40px !important;[^}]*max-height: 40px !important;/);
});

test("P92 stays out of phone widths, transitions, gradients, doubled ids and later test guards", () => {
  const b = block();
  assert.doesNotMatch(b, /max-width:\s*640px/);
  assert.doesNotMatch(b, /\.modal\b/);
  assert.doesNotMatch(b, /\.toast\b/);
  assert.doesNotMatch(b, /transition:\s*all/);
  assert.doesNotMatch(b, /gradient\(/);
  assert.doesNotMatch(b, /#[\w-]+#[\w-]+/);
});
