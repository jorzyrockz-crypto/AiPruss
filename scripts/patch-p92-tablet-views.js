/* P92 - tablet calendar, tasks, dialogs and AI settings fixes.

   Touch audit at 641-1366 px found:
   - Calendar top bar overlapped at 641-767 px: arrows shrank to 9 px and the
     Today pill covered the view switch. It now wraps and uses 40 px controls.
   - The week header printed the full and short day name together.
   - Task tabs, task view pills, task quick chips, event footer buttons and AI
     provider tiles were 28-38 px tall. They now reach the 40 px touch floor.
   - The event editor overflowed its frame at 721 px and up because the body
     columns used 1fr tracks without a zero minimum. The body stacks below
     901 px and uses minmax(0, 1fr) tracks above.
   - The AI settings close button showed its label as text on touch, and the
     event close button stretched into a 30 x 50 pill. Both stay square icons.

   Idempotent, latin1. Rewrites the P92 block from its marker, else appends. */
const fs = require("fs");
const path = require("path");

const cssFile = path.join(__dirname, "..", "assets", "paperuss-docs.css");
let css = fs.readFileSync(cssFile, "latin1");
const MARK = "/* P92 - TABLET CALENDAR, TASKS, DIALOGS AND AI SETTINGS";
const prev = css.indexOf(MARK);
if (prev >= 0) css = css.slice(0, prev).replace(/\s*$/, "\n");

const block = `


/* P92 - TABLET CALENDAR, TASKS, DIALOGS AND AI SETTINGS
   The calendar top bar wraps so its controls do not overlap at 641-767 px.
   Calendar, task and dialog controls reach a 40 px touch height. The event
   editor body stacks below 901 px and uses zero-minimum grid tracks above it,
   so no field runs past the right edge. The AI settings close button no longer
   prints its label inside the icon. */
@media (min-width: 641px) {
  html[data-theme] body #calendarView .cal-topbar {
    flex-wrap: wrap !important;
    row-gap: 8px !important;
  }
  html[data-theme] body #calendarView .cal-date-nav { flex: 0 0 auto !important; }
  html[data-theme] body #calendarView .cal-nav-arrow {
    flex: 0 0 auto !important;
    width: 40px !important;
    min-width: 40px !important;
    height: 40px !important;
    min-height: 40px !important;
  }
  html[data-theme] body #calendarView .btn.cal-today-pill {
    flex: 0 0 auto !important;
    height: 40px !important;
    min-height: 40px !important;
    padding: 0 14px !important;
  }
  html[data-theme] body #calendarView .cal-view-segmented {
    flex: 0 0 auto !important;
    height: auto !important;
    min-height: 48px !important;
    padding: 3px !important;
  }
  html[data-theme] body #calendarView .cal-seg-btn {
    height: 40px !important;
    min-height: 40px !important;
    padding: 0 14px !important;
  }
  html[data-theme] body #calendarView .cal-create-event-btn {
    flex: 0 0 auto !important;
    height: 40px !important;
    min-height: 40px !important;
    padding: 0 16px !important;
  }
  html[data-theme] body #calendarView .cdh-name .cdh-abbr { display: none !important; }
  html[data-theme] body #calendarView .cdh-name .cdh-full { display: inline !important; }
  html[data-theme] body #tasksView #tasksTabs .mh-tab {
    min-height: 40px !important;
    height: 40px !important;
    padding: 0 13px !important;
  }
  html[data-theme] body #tasksView #taskCreateBar .v46-view-pill-btn {
    min-height: 40px !important;
    height: 40px !important;
    padding: 0 14px !important;
  }
  html[data-theme] body .v47-task-modal .v47-qchip {
    min-height: 40px !important;
    padding: 0 12px !important;
  }
  html[data-theme] body .paperuss-ai-settings-dialog .paperuss-ai-provider-grid button {
    min-height: 40px !important;
    height: auto !important;
  }
  html[data-theme] body .paperuss-dialog-header .icon-btn[aria-label]::after {
    content: none !important;
    display: none !important;
  }
  html[data-theme] body .v445-eem-footer .btn {
    min-height: 40px !important;
  }
  html[data-theme] body .v445-event-editor-modal .v454-event-card-close,
  html[data-theme] body .pj-project-dialog .v454-event-card-close {
    width: 40px !important;
    min-width: 40px !important;
    height: 40px !important;
    min-height: 40px !important;
    max-height: 40px !important;
    flex: 0 0 40px !important;
    border-radius: 9px !important;
  }
}
@media (min-width: 721px) and (max-width: 900px) {
  html[data-theme] body .v445-eem-body-columns {
    grid-template-columns: minmax(0, 1fr) !important;
    max-height: calc(100dvh - 190px) !important;
    overflow-y: auto !important;
  }
}
@media (min-width: 901px) {
  html[data-theme] body.paperuss-tablet-mode .v445-event-editor-modal {
    width: min(840px, calc(100vw - 24px)) !important;
    max-width: min(840px, calc(100vw - 24px)) !important;
  }
  html[data-theme] body .v445-eem-body-columns {
    grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr) !important;
  }
}
@media (min-width: 721px) {
  html[data-theme] body .v445-eem-col,
  html[data-theme] body .v445-eem-field,
  html[data-theme] body .v445-eem-grid-2 {
    min-width: 0 !important;
  }
  html[data-theme] body .v445-eem-grid-2 {
    grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
  }
  html[data-theme] body .v445-eem-input-icon-wrap,
  html[data-theme] body .v445-eem-input-icon-wrap input,
  html[data-theme] body .v445-eem-input-icon-wrap select,
  html[data-theme] body .v445-eem-field input,
  html[data-theme] body .v445-eem-field select,
  html[data-theme] body .v445-eem-field textarea {
    min-width: 0 !important;
    max-width: 100% !important;
    box-sizing: border-box !important;
  }
}`;

css = css.replace(/\s*$/, "\n") + block;
fs.writeFileSync(cssFile, css, "latin1");
console.log("P92 applied: tablet calendar, tasks, dialogs and AI settings");
